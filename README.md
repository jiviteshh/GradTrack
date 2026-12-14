<div align="center">

<img src="logo.png" width="120" alt="GradTrack Logo">

# GradTrack – KL University

</div>

GradTrack is a Chrome and Chromium browser extension that collects course names, course codes, and credits from the KL University ERP.

It creates a semester-wise course and credit catalogue. You can also view courses by graduation requirement category and download the catalogue as an Excel workbook.

> **Note:** GradTrack reads information available in the ERP. Category names and catalogue credit totals are for reference only. They do not confirm that you have earned those credits or completed your graduation requirements. Always confirm your graduation requirements and earned credits with your department.

## Requirements

Before installing GradTrack, make sure you have:

- Google Chrome or another Chromium browser that supports Manifest V3 side panels.
- An active KL University ERP account.
- Access to the [KL University ERP](https://newerp.kluniversity.in/).
- Access to course handout details in the ERP so GradTrack can read course credits.

## Install GradTrack

### Step 1: Download GradTrack

1. Open [GradTrack on GitHub](https://github.com/jiviteshh/GradTrack).
2. Click **Code → Download ZIP**.
3. Extract the downloaded ZIP file.

You can also download the project using Git:

```sh
git clone https://github.com/jiviteshh/GradTrack.git
```

### Step 2: Add GradTrack to Chrome

1. Open **Google Chrome**.
2. Enter this in the address bar:

   `chrome://extensions/`

3. Press **Enter**.
4. At the **top-right**, find **Developer mode**.
5. Turn **Developer mode ON**.
6. Click **Load unpacked**.
7. Select the extracted **GradTrack** folder.
8. Click **Select Folder**.
9. **GradTrack – KLU** will be added to Chrome.
10. Pin GradTrack to your browser toolbar if you want quick access.

**Important:** Select the inner `GradTrack` folder that contains `manifest.json`. Do not select the ZIP file or an outer folder that does not contain `manifest.json`.

For other Chromium browsers, open their extensions page and follow the same installation steps.

## How to Use GradTrack

### Step 1: Open KL University ERP

1. Open the [KL University ERP](https://newerp.kluniversity.in/).
2. Log in using your ERP credentials.
3. Keep the ERP tab open and make sure you are signed in.

### Step 2: Open GradTrack

1. Click the **GradTrack** icon in your browser toolbar.
2. The GradTrack side panel will open.
3. Check the ERP connection status shown in the panel.
4. If the ERP session is not detected, click the **Refresh Status** button beside the ERP status.

### Step 3: Scan Your Semesters

1. Click **Scan All Semesters**.
2. GradTrack will look for the **Course Handouts** section in your logged-in ERP.
3. It will scan the available academic years and semesters.
4. Follow the progress bar to see how many semesters have been completed.

Keep the ERP tab open while the scan is running.

### Step 4: View Your Courses and Credits

After scanning is complete, you can:

- View courses semester by semester.
- Expand or collapse individual semesters.
- Switch between **Semester View** and **Category View**.
- Check course names, course codes, and credits.
- Review the catalogue grouped by graduation requirement categories.

### Step 5: Download Your Excel Workbook

1. Click the **Excel** button.
2. GradTrack will generate an Excel workbook containing your semester-wise course catalogue.
3. The workbook will be downloaded to your device.

## What If a Semester Scan Fails?

If a semester cannot be scanned:

1. Click **Retry Failed Semesters** to try scanning the failed semesters again.
2. Make sure the ERP tab is still open and you are signed in.
3. If GradTrack cannot find the Course Handouts section, open that section manually in the ERP and try again.
4. If a particular course handout cannot be found, open it directly in the ERP and retry.

Some courses may not display their credits in a format GradTrack can read. In such cases, check the course handout directly in the ERP.

## Data and Privacy

GradTrack is designed to keep your catalogue data on your device.

- The extension accesses pages only on `newerp.kluniversity.in`.
- Course information extracted from the ERP is saved in Chrome's local extension storage.
- Your saved catalogue remains available when you close and reopen the GradTrack panel.
- GradTrack does not send your course catalogue to any external service.
- Excel files are generated directly in your browser and downloaded to your device.
- Your ERP password and session details should never be shared with anyone.
- Removing the extension or clearing its stored data will remove the locally saved catalogue.

## How to Update GradTrack

If you installed GradTrack manually from GitHub, follow these steps whenever a new version is available:

1. Open the [GradTrack GitHub repository](https://github.com/jiviteshh/GradTrack).
2. Download the latest ZIP file or pull the latest changes if you cloned the repository.
3. Extract the updated files if you downloaded the ZIP.
4. Open `chrome://extensions/`.
5. Find the **GradTrack – KLU** extension.
6. Click the **Reload** icon on the extension card.

The updated version will be loaded.

**Note:** This GitHub repository currently provides GradTrack for manual installation. A Chrome Web Store release would be a separate distribution method.

## Project Structure

The main project files are organised as follows:

```text
GradTrack/
├── manifest.json
├── src/
│   ├── background.js
│   ├── calculator.js
│   ├── content.js
│   ├── extractor.js
│   └── classification/
├── popup/
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
└── assets/
```

## Developer

**Developed by Jivitesh.**
