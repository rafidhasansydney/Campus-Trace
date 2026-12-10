<?php
declare(strict_types=1);

final class Reports
{
    private const FIELDS = 'i.id, i.type, i.name, i.place, i.happened_on AS date, i.description,
        i.status, c.name AS category, i.category_id, (i.photo_data IS NOT NULL) AS has_photo';

    public function __construct(private readonly Database $db)
    {
    }

    public function categories(): array
    {
        return $this->db->query('SELECT id, name FROM categories ORDER BY display_order, id')->fetchAll();
    }

    public function browse(array $filters): array
    {
        $where = [];
        $values = [];
        $type = $filters['type'] ?? 'all';
        if ($type !== 'all') {
            $where[] = 'i.type = ?';
            $values[] = $this->type($type);
        }
        $category = $filters['category'] ?? '';
        if ($category !== '') {
            $where[] = 'c.name = ?';
            $values[] = Input::text($filters, 'category', 'Category', 70);
        }
        $from = ' FROM items i JOIN categories c ON c.id = i.category_id';
        $clause = $where ? ' WHERE ' . implode(' AND ', $where) : '';
        $total = (int) $this->db->query('SELECT COUNT(*)' . $from . $clause, $values)->fetchColumn();
        $pages = max(1, (int) ceil($total / 10));
        $page = min(Input::id($filters['page'] ?? 1), $pages);
        $offset = ($page - 1) * 10;

        $reports = $this->db->query(
            'SELECT ' . self::FIELDS . $from . $clause .
            " ORDER BY i.happened_on DESC, i.id DESC LIMIT 10 OFFSET {$offset}",
            $values
        )->fetchAll();
        return ['reports' => $reports, 'total' => $total, 'pages' => $pages, 'page' => $page];
    }

    public function mine(int $userId): array
    {
        return $this->db->query(
            'SELECT ' . self::FIELDS . ', i.proof_question, i.expected_answer,
             (SELECT COUNT(*) FROM claims a WHERE a.item_id = i.id) AS claim_count
             FROM items i JOIN categories c ON c.id = i.category_id
             WHERE i.user_id = ? ORDER BY i.id DESC',
            [$userId]
        )->fetchAll();
    }

    public function details(int $id, ?array $viewer): array
    {
        $row = $this->db->query(
            'SELECT ' . self::FIELDS . ', i.user_id, i.proof_question
             FROM items i JOIN categories c ON c.id = i.category_id WHERE i.id = ?',
            [$id]
        )->fetch();
        if (!$row) {
            throw new HttpError(404, 'This report could not be found.');
        }
        $row['can_claim'] = $viewer !== null && (int) $viewer['id'] !== (int) $row['user_id']
            && $row['type'] === 'Found' && $row['status'] === 'open';
        $row['claim_pending'] = $row['can_claim'] && (bool) $this->db->query(
            "SELECT id FROM claims WHERE item_id = ? AND user_id = ? AND status = 'pending' LIMIT 1",
            [$id, $viewer['id']]
        )->fetchColumn();
        $row['can_claim'] = $row['can_claim'] && !$row['claim_pending'];
        if (!$row['can_claim']) {
            unset($row['proof_question']);
        }
        unset($row['user_id']);
        return $row;
    }

    public function save(int $userId, array $data, ?array $file): array
    {
        $id = isset($data['id']) && $data['id'] !== '' ? Input::id($data['id']) : null;
        $type = $this->type($data['type'] ?? '');
        $category = Input::id($data['categoryId'] ?? null);
        if (!$this->db->query('SELECT id FROM categories WHERE id = ?', [$category])->fetchColumn()) {
            throw new HttpError(422, 'Select an available category.');
        }
        $date = Input::text($data, 'date', 'Date', 10);
        $parsed = DateTimeImmutable::createFromFormat('!Y-m-d', $date, new DateTimeZone('Asia/Dhaka'));
        if (!$parsed || $parsed->format('Y-m-d') !== $date || $parsed > new DateTimeImmutable('today', new DateTimeZone('Asia/Dhaka'))) {
            throw new HttpError(422, 'Enter a valid date that is not in the future.');
        }

        $values = [
            $category, $type, Input::text($data, 'name', 'Item name', 120),
            Input::text($data, 'place', 'Campus location', 120), $date,
            Input::text($data, 'description', 'Description', 1600),
            $type === 'Found' ? Input::text($data, 'proofQuestion', 'Proof question', 240) : null,
            $type === 'Found' ? Input::text($data, 'expectedAnswer', 'Expected answer', 500) : null,
        ];
        $photo = $this->photo($file);
        $remove = ($data['removePhoto'] ?? '') === '1';

        return $this->db->transaction(function () use ($id, $userId, $values, $photo, $remove): array {
            if ($id === null) {
                $this->db->query(
                    'INSERT INTO items (user_id, category_id, type, name, place, happened_on, description,
                     proof_question, expected_answer, photo_type, photo_data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [$userId, ...$values, $photo[0] ?? null, $photo[1] ?? null]
                );
                return ['id' => (int) $this->db->pdo->lastInsertId()];
            }

            $this->checkEditable($id, $userId);
            $sql = 'UPDATE items SET category_id = ?, type = ?, name = ?, place = ?, happened_on = ?,
                    description = ?, proof_question = ?, expected_answer = ?';
            if ($photo !== null || $remove) {
                $sql .= ', photo_type = ?, photo_data = ?';
                array_push($values, $photo[0] ?? null, $photo[1] ?? null);
            }
            $this->db->query($sql . ' WHERE id = ?', [...$values, $id]);
            return ['id' => $id];
        });
    }

    public function remove(int $id, int $userId): array
    {
        return $this->db->transaction(function () use ($id, $userId): array {
            $this->checkEditable($id, $userId);
            $this->db->query('DELETE FROM items WHERE id = ?', [$id]);
            return ['ok' => true];
        });
    }

    public function closeLost(int $id, int $userId): array
    {
        return $this->db->transaction(function () use ($id, $userId): array {
            $item = $this->checkEditable($id, $userId);
            if ($item['type'] !== 'Lost') {
                throw new HttpError(409, 'Only a lost report can be resolved here.');
            }
            $this->db->query("UPDATE items SET status = 'closed' WHERE id = ?", [$id]);
            return ['ok' => true];
        });
    }

    public function image(int $id): array
    {
        $photo = $this->db->query('SELECT photo_type, photo_data FROM items WHERE id = ?', [$id])->fetch();
        if (!$photo || !$photo['photo_data']) {
            throw new HttpError(404, 'Photo not found.');
        }
        return $photo;
    }

    public function lock(int $id): array
    {
        $item = $this->db->query('SELECT id, user_id, type, name, status FROM items WHERE id = ? FOR UPDATE', [$id])->fetch();
        return $item ?: throw new HttpError(404, 'This report could not be found.');
    }

    private function checkEditable(int $id, int $userId): array
    {
        $item = $this->lock($id);
        if ((int) $item['user_id'] !== $userId) {
            throw new HttpError(403, 'You can change only your own reports.');
        }
        $claim = $this->db->query('SELECT id FROM claims WHERE item_id = ? LIMIT 1', [$id])->fetchColumn();
        if ($item['status'] !== 'open' || $claim) {
            throw new HttpError(409, 'This report is locked because its claim or return history must be kept.');
        }
        return $item;
    }

    private function type(mixed $type): string
    {
        if (!in_array($type, ['Lost', 'Found'], true)) {
            throw new HttpError(422, 'Choose Lost or Found.');
        }
        return $type;
    }

    private function photo(?array $file): ?array
    {
        if (!$file || $file['error'] === UPLOAD_ERR_NO_FILE) {
            return null;
        }
        if ($file['error'] !== UPLOAD_ERR_OK || $file['size'] > 2 * 1024 * 1024 || !is_uploaded_file($file['tmp_name'])) {
            throw new HttpError(422, 'Choose an image no larger than 2 MB.');
        }
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
        $image = @getimagesize($file['tmp_name']);
        if (!$image || !in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true) || $image['mime'] !== $mime) {
            throw new HttpError(422, 'Choose a valid JPG, PNG, or WebP image.');
        }
        $bytes = file_get_contents($file['tmp_name']);
        if ($bytes === false) {
            throw new HttpError(422, 'The image could not be read.');
        }
        return [$mime, $bytes];
    }
}

final class Claims
{
    public function __construct(private readonly Database $db, private readonly Reports $reports)
    {
    }

    public function submit(int $userId, array $data): array
    {
        $id = Input::id($data['itemId'] ?? null);
        $answer = Input::text($data, 'answer', 'Ownership evidence', 1600);

        return $this->db->transaction(function () use ($userId, $id, $answer): array {
            $item = $this->reports->lock($id);
            if ($item['type'] !== 'Found' || $item['status'] !== 'open' || (int) $item['user_id'] === $userId) {
                throw new HttpError(409, 'This item is not open for your ownership claim.');
            }
            $prior = $this->db->query(
                "SELECT id FROM claims WHERE item_id = ? AND user_id = ? AND status = 'pending'",
                [$id, $userId]
            )->fetchColumn();
            if ($prior) {
                throw new HttpError(409, 'You already have a pending claim for this item.');
            }
            $this->db->query('INSERT INTO claims (item_id, user_id, answer) VALUES (?, ?, ?)', [$id, $userId, $answer]);
            return ['id' => (int) $this->db->pdo->lastInsertId()];
        });
    }

    public function mine(int $userId): array
    {
        return $this->db->query(
            'SELECT a.id, i.name, i.status AS item_status, a.status, a.pickup_instructions, a.created_at
             FROM claims a JOIN items i ON i.id = a.item_id WHERE a.user_id = ? ORDER BY a.id DESC',
            [$userId]
        )->fetchAll();
    }

    public function queue(): array
    {
        return $this->db->query(
            "SELECT a.id, a.item_id, i.name, i.place, i.proof_question, i.expected_answer, i.status AS item_status,
             u.name AS claimant, a.answer, a.status, a.pickup_instructions
             FROM claims a JOIN items i ON i.id = a.item_id JOIN users u ON u.id = a.user_id
             ORDER BY (a.status = 'pending') DESC, a.id DESC"
        )->fetchAll();
    }

    public function review(int $adminId, array $data): array
    {
        $id = Input::id($data['id'] ?? null);
        $decision = $data['decision'] ?? '';
        if (!in_array($decision, ['approved', 'rejected'], true)) {
            throw new HttpError(422, 'Choose Approve or Reject.');
        }
        $pickup = $decision === 'approved' ? Input::text($data, 'pickup', 'Pickup instructions', 500) : null;

        return $this->db->transaction(function () use ($id, $adminId, $decision, $pickup): array {
            [$claim, $item] = $this->lockClaimAndItem($id);
            if ($claim['status'] !== 'pending' || $item['status'] !== 'open') {
                throw new HttpError(409, 'This claim can no longer be reviewed.');
            }

            $this->db->query(
                'UPDATE claims SET status = ?, pickup_instructions = ?, reviewed_by = ?, reviewed_at = UTC_TIMESTAMP() WHERE id = ?',
                [$decision, $pickup, $adminId, $id]
            );
            $this->notify((int) $claim['user_id'], $id, $decision === 'approved'
                ? 'Your ownership claim was approved. Check My Claims for pickup instructions.'
                : 'Your ownership claim was not approved.');

            if ($decision === 'approved') {
                $this->db->query("UPDATE items SET status = 'reserved' WHERE id = ?", [$item['id']]);
                $others = $this->db->query(
                    "SELECT id, user_id FROM claims WHERE item_id = ? AND status = 'pending' FOR UPDATE",
                    [$item['id']]
                )->fetchAll();
                $this->db->query(
                    "UPDATE claims SET status = 'rejected', reviewed_by = ?, reviewed_at = UTC_TIMESTAMP()
                     WHERE item_id = ? AND status = 'pending'",
                    [$adminId, $item['id']]
                );
                foreach ($others as $other) {
                    $this->notify((int) $other['user_id'], (int) $other['id'], 'Another ownership claim was approved for this item.');
                }
            }
            return ['ok' => true];
        });
    }

    public function returned(int $id): array
    {
        return $this->db->transaction(function () use ($id): array {
            [$claim, $item] = $this->lockClaimAndItem($id);
            if ($claim['status'] !== 'approved' || $item['status'] !== 'reserved') {
                throw new HttpError(409, 'Only a reserved item can be marked returned.');
            }
            $this->db->query("UPDATE items SET status = 'returned' WHERE id = ?", [$item['id']]);
            $this->notify((int) $claim['user_id'], $id, 'Your item was marked returned.');
            return ['ok' => true];
        });
    }

    public function inbox(int $userId): array
    {
        return $this->db->query(
            'SELECT id, message, read_at, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC',
            [$userId]
        )->fetchAll();
    }

    public function markRead(int $id, int $userId): array
    {
        $this->db->query(
            'UPDATE notifications SET read_at = UTC_TIMESTAMP() WHERE id = ? AND user_id = ? AND read_at IS NULL',
            [$id, $userId]
        );
        return ['ok' => true];
    }

    private function lockClaimAndItem(int $id): array
    {
        $itemId = $this->db->query('SELECT item_id FROM claims WHERE id = ?', [$id])->fetchColumn();
        if (!$itemId) {
            throw new HttpError(404, 'Claim not found.');
        }
        $item = $this->reports->lock((int) $itemId);
        $claim = $this->db->query('SELECT user_id, status FROM claims WHERE id = ? FOR UPDATE', [$id])->fetch();
        return [$claim, $item];
    }

    private function notify(int $userId, int $claimId, string $message): void
    {
        $this->db->query('INSERT INTO notifications (user_id, claim_id, message) VALUES (?, ?, ?)', [$userId, $claimId, $message]);
    }
}
