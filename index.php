<?php
/**
 * Finanzdashboard - Entry Point
 */

require_once __DIR__ . '/config/bootstrap.php';

// TODO: Routing implementieren
include __DIR__ . '/templates/header.php';
include __DIR__ . '/pages/dashboard.php';
include __DIR__ . '/templates/footer.php';
