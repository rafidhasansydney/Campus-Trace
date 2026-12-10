<?php
declare(strict_types=1);

final class HttpError extends RuntimeException
{
    public function __construct(public readonly int $status, string $message)
    {
        parent::__construct($message);
    }
}

final class Database
{
    public readonly PDO $pdo;

    public function __construct()
    {
        $host = getenv('DB_HOST') ?: '127.0.0.1';
        $port = getenv('DB_PORT') ?: '3306';
        $name = getenv('DB_NAME') ?: 'campus_trace';
        $user = getenv('DB_USER') ?: 'root';
        $password = getenv('DB_PASSWORD');
        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];

        $caFile = getenv('DB_SSL_CA');
        if ($caFile) {
            $options[PDO::MYSQL_ATTR_SSL_CA] = $caFile;
            $options[PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT] = true;
        }

        $this->pdo = new PDO(
            "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4",
            $user,
            $password === false ? '' : $password,
            $options
        );
    }

    public function query(string $sql, array $parameters = []): PDOStatement
    {
        $statement = $this->pdo->prepare($sql);
        $statement->execute($parameters);
        return $statement;
    }

    public function transaction(callable $operation): mixed
    {
        $this->pdo->beginTransaction();
        try {
            $result = $operation();
            $this->pdo->commit();
            return $result;
        } catch (Throwable $error) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $error;
        }
    }
}

final class Input
{
    public static function text(array $data, string $field, string $label, int $limit): string
    {
        $value = is_string($data[$field] ?? null) ? trim($data[$field]) : '';
        if ($value === '' || preg_match('//u', $value) !== 1 || preg_match_all('/./us', $value) > $limit) {
            throw new HttpError(422, "{$label} must have 1 to {$limit} characters.");
        }
        return $value;
    }

    public static function email(array $data): string
    {
        $email = strtolower(self::text($data, 'email', 'Email address', 254));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new HttpError(422, 'Enter a valid email address.');
        }
        return $email;
    }

    public static function password(array $data, string $field = 'password'): string
    {
        $value = $data[$field] ?? null;
        if (!is_string($value) || strlen($value) < 8 || strlen($value) > 72 || str_contains($value, "\0")) {
            throw new HttpError(422, 'Use a password between 8 and 72 bytes.');
        }
        return $value;
    }

    public static function id(mixed $value): int
    {
        $id = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($id === false) {
            throw new HttpError(422, 'Invalid record ID.');
        }
        return $id;
    }
}

final class Accounts
{
    private const COOKIE = 'campus_trace_session';

    public function __construct(private readonly Database $db)
    {
    }

    public function current(): ?array
    {
        $token = $this->token();
        if ($token === null) {
            return null;
        }
        $row = $this->db->query(
            'SELECT u.id, u.name, u.email, u.role FROM sessions s JOIN users u ON u.id = s.user_id
             WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP()',
            [hash('sha256', $token)]
        )->fetch();
        return $row ?: null;
    }

    public function requireUser(): array
    {
        return $this->current() ?? throw new HttpError(401, 'Log in to continue.');
    }

    public function requireAdmin(): array
    {
        $user = $this->requireUser();
        if ($user['role'] !== 'admin') {
            throw new HttpError(403, 'Administrator access is required.');
        }
        return $user;
    }

    public function signup(array $data): array
    {
        $name = Input::text($data, 'name', 'Full name', 100);
        $email = Input::email($data);
        $password = Input::password($data);
        try {
            $this->db->query(
                'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
                [$name, $email, password_hash($password, PASSWORD_DEFAULT)]
            );
        } catch (PDOException $error) {
            $this->checkDuplicate($error);
        }
        return $this->start((int) $this->db->pdo->lastInsertId());
    }

    public function login(array $data): array
    {
        $email = Input::email($data);
        $password = $data['password'] ?? '';
        $user = $this->db->query('SELECT id, password_hash FROM users WHERE email = ?', [$email])->fetch();
        if (!$user || !is_string($password) || strlen($password) > 72 || !password_verify($password, $user['password_hash'])) {
            throw new HttpError(401, 'Email or password is incorrect.');
        }
        return $this->start((int) $user['id']);
    }

    public function logout(): array
    {
        $token = $this->token();
        if ($token !== null) {
            $this->db->query('DELETE FROM sessions WHERE token_hash = ?', [hash('sha256', $token)]);
        }
        $this->cookie('', time() - 3600);
        return ['user' => null];
    }

    public function changeDetails(array $data): array
    {
        $user = $this->requireUser();
        $name = Input::text($data, 'name', 'Full name', 100);
        $email = Input::email($data);
        try {
            $this->db->query('UPDATE users SET name = ?, email = ? WHERE id = ?', [$name, $email, $user['id']]);
        } catch (PDOException $error) {
            $this->checkDuplicate($error);
        }
        return ['user' => $this->current()];
    }

    public function changePassword(array $data): array
    {
        $user = $this->requireUser();
        $new = Input::password($data);
        $old = $data['currentPassword'] ?? '';
        $tokenHash = hash('sha256', $this->token() ?? '');
        $this->db->transaction(function () use ($user, $new, $old, $tokenHash): void {
            $hash = $this->db->query('SELECT password_hash FROM users WHERE id = ? FOR UPDATE', [$user['id']])->fetchColumn();
            if (!is_string($old) || strlen($old) > 72 || !password_verify($old, $hash)) {
                throw new HttpError(422, 'The current password is incorrect.');
            }
            $this->db->query('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($new, PASSWORD_DEFAULT), $user['id']]);
            $this->db->query('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?', [$user['id'], $tokenHash]);
        });
        return ['ok' => true];
    }

    private function start(int $id): array
    {
        $old = $this->token();
        $token = bin2hex(random_bytes(32));
        $this->db->query('DELETE FROM sessions WHERE expires_at <= UTC_TIMESTAMP()');
        $this->db->transaction(function () use ($id, $old, $token): void {
            if ($old !== null) {
                $this->db->query('DELETE FROM sessions WHERE token_hash = ?', [hash('sha256', $old)]);
            }
            $this->db->query(
                'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 1 DAY))',
                [hash('sha256', $token), $id]
            );
        });
        $this->cookie($token, time() + 86400);
        return ['user' => $this->db->query('SELECT id, name, email, role FROM users WHERE id = ?', [$id])->fetch()];
    }

    private function token(): ?string
    {
        $token = $_COOKIE[self::COOKIE] ?? null;
        return is_string($token) && preg_match('/^[a-f0-9]{64}$/D', $token) ? $token : null;
    }

    private function cookie(string $value, int $expires): void
    {
        setcookie(self::COOKIE, $value, [
            'expires' => $expires,
            'path' => '/',
            'httponly' => true,
            'secure' => getenv('VERCEL') === '1' || ($_SERVER['HTTPS'] ?? '') === 'on',
            'samesite' => 'Lax',
        ]);
    }

    private function checkDuplicate(PDOException $error): never
    {
        if (($error->errorInfo[1] ?? null) === 1062) {
            throw new HttpError(409, 'This email address is already in use.');
        }
        throw $error;
    }
}
