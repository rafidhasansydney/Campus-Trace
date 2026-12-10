<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require __DIR__ . '/../app/Core.php';

$host = getenv('DB_HOST') ?: '127.0.0.1';
if (!in_array($host, ['127.0.0.1', 'localhost', '::1'], true)) {
    fwrite(STDERR, "Demo reports can only be added to a local database.\n");
    exit(1);
}

function demoPhotos(string $filename, int $columns): array
{
    $sheet = imagecreatefromwebp(__DIR__ . '/../public/assets/' . $filename);
    if (!$sheet) {
        throw new RuntimeException('Could not read the demo photo sheet.');
    }

    $photos = [];
    for ($index = 0; $index < 2 * $columns; $index++) {
        $column = $index % $columns;
        $row = intdiv($index, $columns);
        $x = intdiv($column * imagesx($sheet), $columns);
        $y = intdiv($row * imagesy($sheet), 2);
        $width = intdiv(($column + 1) * imagesx($sheet), $columns) - $x;
        $height = intdiv(($row + 1) * imagesy($sheet), 2) - $y;
        $photo = imagecrop($sheet, compact('x', 'y', 'width', 'height'));
        if (!$photo) {
            throw new RuntimeException('Could not crop a demo item photo.');
        }
        ob_start();
        imagewebp($photo, null, 82);
        $photos[] = ob_get_clean();
    }
    return $photos;
}

$reports = [
    'Found' => [
        ['Yellow water bottle', 'Personal Items', 'Library entrance', 'A yellow metal bottle was left on the bench by the entrance.', 'What words are written under the bottle?', 'Morning shift', 0],
        ['Green backpack', 'Bags', 'Student lounge', 'A dark green backpack was found beside the lounge seats.', 'What is in the front pocket?', 'A purple pen', 2],
        ['Black Android phone', 'Mobile Phones', 'Outside Room 204', 'A black phone was found just outside the classroom after the afternoon lecture.', 'What is on the inside of the phone case?', 'A blue star sticker', 4],
        ['USB charging cable', 'Electronics & Accessories', 'Library study area', 'A charging cable was left beside the shared socket.', 'What colour is the tape around one end?', 'Red', 3],
        ['Blue notebook', 'Books & Stationery', 'Seminar room', 'A blue spiral notebook was left on a desk after the afternoon session.', 'What subject is written on the first page?', 'Discrete mathematics', 5],
        ['Small key ring', 'Keys', 'Main gate', 'A small key ring was picked up near the main gate.', 'How many keys are on the ring?', 'Three', 6],
        ['Brown wallet', 'Cash & Wallets', 'Cafeteria', 'A brown wallet was found under a table near the cafeteria counter.', 'What is in the outer pocket?', 'A folded bus ticket', 7],
    ],
    'Lost' => [
        ['Black headphones', 'Electronics & Accessories', 'Computer lab', 'I may have left my over-ear headphones by one of the lab computers. The photo shows the headphones.', null, null, 1],
        ['Student ID holder', 'ID Cards & Documents', 'Cafeteria', 'I last had my dark blue card holder while getting lunch.', null, null, 8],
        ['Canvas tote bag', 'Bags', 'Campus bus stop', 'I may have left a plain canvas tote on the bench after class.', null, null, 9],
        ['Steel water bottle', 'Personal Items', 'Courtyard', 'I lost a steel bottle with a blue lid after sitting in the courtyard.', null, null, 10],
        ['Clear umbrella', 'Other', 'Covered walkway', 'I left a clear umbrella with a curved handle near the walkway.', null, null, 11],
    ],
];

try {
    $photos = function_exists('imagecreatefromwebp')
        ? [...demoPhotos('report-samples.webp', 2), ...demoPhotos('report-samples-extra.webp', 4)]
        : [];
    $today = new DateTimeImmutable('today', new DateTimeZone('Asia/Dhaka'));
    $db = new Database();
    [$added, $updated] = $db->transaction(function () use ($db, $reports, $photos, $today): array {
        $categoryIds = $db->query('SELECT name, id FROM categories')->fetchAll(PDO::FETCH_KEY_PAIR);
        $count = 0;
        $updated = 0;

        foreach ($reports as $type => $entries) {
            [$student, $email] = $type === 'Found'
                ? ['Nadia Rahman (Demo)', 'finder@campustrace.invalid']
                : ['Sami Ahmed (Demo)', 'student@campustrace.invalid'];
            $db->query(
                'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)
                 ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)',
                [$student, $email, password_hash(bin2hex(random_bytes(24)), PASSWORD_DEFAULT)]
            );
            $userId = (int) $db->pdo->lastInsertId();

            foreach ($entries as $daysAgo => [$name, $category, $place, $description, $question, $answer, $photoIndex]) {
                $photo = $photos[$photoIndex] ?? null;
                $existingId = $db->query(
                    "SELECT id FROM items WHERE user_id = ? AND type = ? AND name = ? AND description LIKE 'Demo report. %'",
                    [$userId, $type, $name]
                )->fetchColumn();
                if ($existingId) {
                    if ($photo !== null) {
                        $updated += $db->query(
                            "UPDATE items SET photo_type = 'image/webp', photo_data = ? WHERE id = ? AND photo_data IS NULL",
                            [$photo, $existingId]
                        )->rowCount();
                    }
                    continue;
                }
                $date = $today->modify("-{$daysAgo} days")->format('Y-m-d');
                $db->query(
                    'INSERT INTO items (user_id, category_id, type, name, place, happened_on, description,
                     proof_question, expected_answer, photo_type, photo_data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [$userId, $categoryIds[$category], $type, $name, $place, $date, 'Demo report. ' . $description,
                     $question, $answer, $photo !== null ? 'image/webp' : null, $photo]
                );
                $count++;
            }
        }
        return [$count, $updated];
    });

    printf("Added %d sample reports and filled %d missing sample photos.\n", $added, $updated);
} catch (Throwable $error) {
    fwrite(STDERR, "Could not add demo reports. Check the local database settings and import database/schema.sql first.\n");
    exit(1);
}
