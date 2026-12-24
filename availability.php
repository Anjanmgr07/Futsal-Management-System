<?php
require __DIR__ . '/includes/bootstrap.php';
$user = require_team();

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, private');

$venueId = filter_var($_GET['venue_id'] ?? null, FILTER_VALIDATE_INT);
$duration = filter_var($_GET['duration'] ?? null, FILTER_VALIDATE_INT);
$rawStart = (string) ($_GET['starts_at'] ?? '');
$start = DateTime::createFromFormat('!Y-m-d\TH:i', $rawStart);
if (!$venueId || !in_array($duration, [1, 2, 3], true) || !$start || $start->format('Y-m-d\TH:i') !== $rawStart || $start <= new DateTime()) {
    http_response_code(400);
    echo json_encode(['available' => false, 'message' => 'Choose a valid future time and duration.']);
    exit;
}

$end = (clone $start)->modify('+' . $duration . ' hours');
$pdo = db();
$venueQuery = $pdo->prepare('SELECT id FROM venues WHERE id = ? AND is_active = 1');
$venueQuery->execute([$venueId]);
$venueExists = (bool) $venueQuery->fetchColumn();
$startsAt = $start->format('Y-m-d H:i:s');
$endsAt = $end->format('Y-m-d H:i:s');
$available = $venueExists
    && venue_booking_slot_available($pdo, $venueId, $startsAt, $endsAt)
    && team_booking_slot_available($pdo, (int) $user['team_id'], $startsAt, $endsAt);

echo json_encode([
    'available' => $available,
    'message' => $available
        ? 'Available now. A request holds this slot for 10 minutes.'
        : 'This slot is booked or temporarily held by another team.',
]);
