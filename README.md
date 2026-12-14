# GradTrack – KL University

GradTrack is a Chrome/Chromium extension that builds a semester-wise course and credit catalogue from the KL University ERP. It can export the catalogue as an Excel workbook.

> **Note:** GradTrack reads information available in the ERP. Category labels and catalogue totals are informational; confirm graduation requirements and earned credits with your department.

## Requirements

- Google Chrome or another Chromium browser that supports Manifest V3 side panels.
- An active KL University ERP account at [newerp.kluniversity.in](https://newerp.kluniversity.in/).
- Access to course handout details in the ERP for credit extraction.

## Install from this GitHub repository

1. Open [GradTrack on GitHub](https://github.com/jiviteshh/GradTrack).
2. Select **Code → Download ZIP** and extract the downloaded archive. Alternatively, clone it:

   ```sh
   git clone https://github.com/jiviteshh/GradTrack.git
   ```

3. In Chrome, open `chrome://extensions`. In another Chromium browser, open its extensions page.
4. Turn on **Developer mode**.
5. Select **Load unpacked** and choose the extracted `GradTrack` folder—the folder that contains `manifest.json`.
6. Pin **GradTrack – KLU** to the browser toolbar if desired.

When installing from a downloaded ZIP, select the inner `GradTrack` folder after extraction, not the ZIP file itself.

## Use GradTrack

1. Sign in to the KL University ERP in a browser tab. Keep the ERP tab open and signed in.
2. Click the GradTrack toolbar icon to open its side panel.
3. Use the status refresh button beside the ERP status if the panel has not detected the active ERP session yet.
4. Click **Scan All Semesters**. GradTrack will look for Course Handouts in the logged-in ERP and scan the available academic years and semesters. The progress bar shows completed semesters.
5. Expand a semester or switch between **Semester View** and **Category View** to review the catalogue.
6. Click **Excel** to download the semester-wise course workbook.

If a semester fails, use **Retry failed semesters**. Keep the ERP tab open during scanning. If GradTrack cannot find the Course Handouts page or a course handout, open that section in the ERP and retry. Some courses may not expose credits in a format GradTrack can read; check the ERP handout directly in that case.

## Data and privacy

- The extension accesses pages only on `newerp.kluniversity.in`.
- The extracted catalogue is saved in Chrome's local extension storage on the same device so it remains available when reopening the panel.
- GradTrack does not send the catalogue to an external service. The Excel workbook is generated in the browser and downloaded to your device.
- Do not share your ERP password or session with anyone. Removing the extension or clearing its stored data removes the locally saved catalogue.

## Updating

For a manual installation, pull or download the updated repository, then open `chrome://extensions` and click the reload icon on the GradTrack card. A Chrome Web Store release is separate; this repository currently provides the source for manual installation.

## Project layout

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

Developed by Jivitesh.
