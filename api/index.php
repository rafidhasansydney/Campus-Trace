<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/app/Core.php';
require_once dirname(__DIR__) . '/app/Reports.php';

header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(array $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_THROW_ON_ERROR | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

try {
    $action = is_string($_GET['action'] ?? null) ? $_GET['action'] : '';
    $method = $_SERVER['REQUEST_METHOD'] ?? '';
    if (!in_array($method, ['GET', 'POST'], true)) {
        throw new HttpError(405, 'This request method is not supported.');
    }
    if ($method === 'POST' && ($_SERVER['HTTP_X_CAMPUS_TRACE'] ?? '') !== '1') {
        throw new HttpError(403, 'This request must come from CampusTrace.');
    }

    try {
        $db = new Database();
        if ($action === 'health' || $action === 'session') {
            $db->query('SELECT id FROM users LIMIT 1');
        }
    } catch (PDOException $error) {
        error_log('CampusTrace database is unavailable. PDO code: ' . $error->getCode());
        throw new HttpError(503, 'The database is unavailable. Check the database setup and try again.');
    }
    $accounts = new Accounts($db);
    $reports = new Reports($db);
    $claims = new Claims($db, $reports);
    $currentId = fn(): int => (int) $accounts->requireUser()['id'];
    $adminId = fn(): int => (int) $accounts->requireAdmin()['id'];
    $adminQueue = function () use ($accounts, $claims): array {
        $accounts->requireAdmin();
        return ['claims' => $claims->queue()];
    };
    $markReturned = function (array $body) use ($accounts, $claims): array {
        $accounts->requireAdmin();
        return $claims->returned(Input::id($body['id'] ?? null));
    };
    $reportId = fn(): int => Input::id($_GET['id'] ?? null);

    if ($method === 'GET') {
        if ($action === 'photo') {
            $photo = $reports->image($reportId());
            header('Content-Type: ' . $photo['photo_type']);
            echo $photo['photo_data'];
            exit;
        }
        respond(match ($action) {
            'health' => ['ok' => true],
            'session' => ['user' => $accounts->current()],
            'categories' => ['categories' => $reports->categories()],
            'reports' => $reports->browse($_GET),
            'report' => ['report' => $reports->details($reportId(), $accounts->current())],
            'my-reports' => ['reports' => $reports->mine($currentId())],
            'my-claims' => ['claims' => $claims->mine($currentId())],
            'notifications' => ['notifications' => $claims->inbox($currentId())],
            'admin-claims' => $adminQueue(),
            default => throw new HttpError(404, 'This API endpoint was not found.'),
        });
    }

    if ($action === 'save-report') {
        respond($reports->save($currentId(), $_POST, $_FILES['photo'] ?? null));
    }
    try {
        $body = json_decode(file_get_contents('php://input'), true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        throw new HttpError(400, 'The request could not be read.');
    }
    if (!is_array($body)) {
        throw new HttpError(400, 'The request body is missing.');
    }

    respond(match ($action) {
        'signup' => $accounts->signup($body),
        'login' => $accounts->login($body),
        'logout' => $accounts->logout(),
        'profile' => $accounts->changeDetails($body),
        'password' => $accounts->changePassword($body),
        'delete-report' => $reports->remove(Input::id($body['id'] ?? null), $currentId()),
        'close-report' => $reports->closeLost(Input::id($body['id'] ?? null), $currentId()),
        'claim' => $claims->submit($currentId(), $body),
        'review' => $claims->review($adminId(), $body),
        'return' => $markReturned($body),
        'read-notification' => $claims->markRead(Input::id($body['id'] ?? null), $currentId()),
        default => throw new HttpError(404, 'This API endpoint was not found.'),
    });
} catch (HttpError $error) {
    respond(['error' => $error->getMessage()], $error->status);
} catch (Throwable $error) {
    error_log('CampusTrace request failed: ' . get_class($error) . ' (' . $error->getCode() . ')');
    respond(['error' => 'Something went wrong. Please try again.'], 500);
}
