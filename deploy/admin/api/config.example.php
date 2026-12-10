<?php
// Control panel settings. Edit this file on the server, never share it.
return [
  // One-time code that unlocks the first-run setup page. It stops anyone else
  // from claiming the panel before you do. Becomes useless once you create the account.
  'setup_token' => 'CHANGE_ME_SETUP_TOKEN',

  // Websites allowed to read the public news feed from the browser.
  // At launch add the main domain (already included below).
  'allowed_origins' => [
    'https://new.b-basket.com',
    'https://b-basket.com',
    'https://www.b-basket.com',
  ],

  // Where this panel lives. Used to build image links. Leave empty to detect automatically.
  'public_base' => 'https://admin.b-basket.com',

  // The public website (shown as "View site" inside the panel).
  'site_url' => 'https://new.b-basket.com',

  'timezone'   => 'Asia/Riyadh',
  'max_upload' => 5 * 1024 * 1024,   // bytes
];
