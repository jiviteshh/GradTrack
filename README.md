<div align="center">

<img src="assets/logo.png" width="120" alt="GradTrack Logo">

# GradTrack – KL University

**Your academic credits, organised in one place.**

</div>

GradTrack is a Chrome and Chromium browser extension that collects course names, course codes, and credits from the KL University ERP.

It creates a semester-wise course and credit catalogue. You can also view courses by graduation requirement category and download the catalogue as an Excel workbook.

**Edge-Extension Link** - https://microsoftedge.microsoft.com/addons/detail/gradtrack-klu/igcgjdmjkgbkipenficdihomieljbgfa

> **Note:** GradTrack reads information available in the ERP. Category names and catalogue credit totals are for reference only. They do not confirm that you have earned those credits or completed your graduation requirements. Always confirm your graduation requirements and earned credits with your department.

## Features

- **Scan All Semesters:** Collect course information across available academic years and semesters.
- **Semester-wise View:** Organise courses by academic year and semester.
- **Category-wise View:** Group courses by graduation requirement categories.
- **Credit Summary:** View course counts and catalogue credit totals.
- **Excel Export:** Download your course catalogue as an Excel workbook.
- **Local Storage:** Save your scanned catalogue in your browser.
- **Scan Progress:** Monitor scanning progress and retry failed semesters.

## Screenshots

### Semester wise view

<p align="center">
  <img src="assets/dashboard.png" width="350" alt="GradTrack Dashboard">
</p>

### Category and Grad Requirement comaparison

<p align="center">
  <img src="assets/course-catalogue.png" width="350" alt="GradTrack Course Catalogue">
</p>

## Requirements

Before installing GradTrack, make sure you have:

- Google Chrome or another Chromium browser that supports Manifest V3 side panels.
- An active KL University ERP account.
- Access to the [KL University ERP](https://newerp.kluniversity.in/).
- Access to course handout details in the ERP so GradTrack can read course credits.

## Installation

### Step 1: Download GradTrack

1. Open the [GradTrack GitHub Repository](https://github.com/jiviteshh/GradTrack).
2. Click **Code → Download ZIP**.
3. Extract the downloaded ZIP file.

Alternatively, clone the repository using Git:

```sh
git clone https://github.com/jiviteshh/GradTrack.git
```

### Step 2: Add GradTrack to Chrome

1. Open **Google Chrome**.
2. Enter `chrome://extensions/` in the address bar.
3. Press **Enter**.
4. Enable **Developer mode** at the top-right.
5. Click **Load unpacked**.
6. Select the extracted **GradTrack** folder containing `manifest.json`.
7. Click **Select Folder**.
8. GradTrack will be added to Chrome.
9. Pin GradTrack to your browser toolbar for quick access.

**Important:** Select the folder containing `manifest.json`, not the ZIP file or an outer folder.

For other Chromium browsers, open their extensions page and follow the same steps.

## How to Use GradTrack

### Step 1: Open KL University ERP

1. Open the [KL University ERP](https://newerp.kluniversity.in/).
2. Log in using your ERP credentials.
3. Keep the ERP tab open and make sure you are signed in.

### Step 2: Open GradTrack

1. Click the **GradTrack** icon in your browser toolbar.
2. The GradTrack side panel will open.
3. Check the ERP connection status.
4. If the session is not detected, click **Refresh Status**.

### Step 3: Scan Your Semesters

1. Navigate to **Course Handouts** in the ERP.
2. Open GradTrack.
3. Click **Scan All Semesters**.
4. Wait for the scan to complete.

Keep the ERP tab open while scanning.

### Step 4: Explore Your Catalogue

After scanning, you can:

- View courses semester by semester.
- Expand or collapse individual semesters.
- Switch between **Semester View** and **Category View**.
- Check course names, codes, and credits.
- Review graduation requirement categories.

### Step 5: Export Your Catalogue

1. Click the **Excel** button.
2. GradTrack generates an Excel workbook.
3. The workbook is downloaded to your device.

## Troubleshooting

If a semester scan fails:

1. Click **Retry Failed Semesters**.
2. Make sure the ERP tab is open and you are signed in.
3. If Course Handouts is not detected, open it manually in the ERP and retry.
4. If a course handout cannot be found, open it directly in the ERP and retry.

Some courses may not display credits in a format GradTrack can read. Check those course handouts directly in the ERP.

## Data and Privacy

GradTrack is designed to keep your catalogue data on your device.

- The extension accesses pages on `newerp.kluniversity.in`.
- Extracted course information is saved in Chrome's local extension storage.
- Your catalogue remains available when you reopen GradTrack.
- GradTrack does not send your course catalogue to external services.
- Excel files are generated locally in your browser.
- Your ERP password is not required by GradTrack.
- Removing the extension or clearing its stored data removes the locally saved catalogue.

## Updating GradTrack

If you installed GradTrack manually from GitHub:

1. Download the latest ZIP from the [GradTrack GitHub Repository](https://github.com/jiviteshh/GradTrack).
2. Extract the updated files.
3. Open `chrome://extensions/`.
4. Find **GradTrack**.
5. Click the **Reload** icon on the extension card.

The updated version will be loaded.

## Project Structure

```text
GradTrack/
├── manifest.json
├── README.md
├── assets/
│   ├── logo.png
│   ├── dashboard.png
│   └── course-catalogue.png
├── src/
│   ├── background.js
│   ├── calculator.js
│   ├── content.js
│   ├── extractor.js
│   └── classification/
└── popup/
    ├── popup.html
    ├── popup.css
    └── popup.js
```

## Developer

**Developed by Jivitesh.**
