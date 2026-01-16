# S3 File Manager

<p align="center">
  <img src="assets/TC-Logo-ICON-1024-no-bg.png" alt="S3 File Manager" width="128" height="128">
</p>

<p align="center">
  <strong>A beautiful, cross-platform desktop application for managing AWS S3 buckets</strong>
</p>

<p align="center">
  <a href="#features">Features</a> •
  <a href="#download">Download</a> •
  <a href="#installation">Installation</a> •
  <a href="#usage">Usage</a> •
  <a href="#security">Security</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-blue?style=for-the-badge" alt="Platform">
  <img src="https://img.shields.io/badge/electron-28.0-47848F?style=for-the-badge&logo=electron" alt="Electron">
  <img src="https://img.shields.io/badge/license-MIT-green?style=for-the-badge" alt="License">
</p>

---

## Features

- **Browse S3 Buckets** - Navigate through folders and files with an intuitive file browser interface
- **File Preview** - Preview images, videos, and audio files directly in the app
- **Audio Player** - Built-in audio player with animated waveform visualization for call recordings
- **Video Player** - Native video playback for MP4, MOV, WebM, and more
- **Upload Files** - Upload single or multiple files to any folder
- **Create Folders** - Organize your bucket with new folders
- **Search** - Quickly find files and folders with real-time search filtering
- **Bulk Operations** - Select multiple files for batch deletion
- **Secure Delete** - DANGER ZONE confirmation requiring you to type "DELETE" to prevent accidental deletions
- **Statistics** - View total file count and storage size at a glance
- **Credentials Storage** - Securely save your AWS credentials locally

## Download

### Latest Release

| Platform | Architecture | Download |
|----------|--------------|----------|
| macOS | Apple Silicon (M1/M2/M3) | [Download DMG](https://github.com/webdevtodayjason/S3-FILE-MANAGER/releases/latest) |
| macOS | Intel | [Download DMG](https://github.com/webdevtodayjason/S3-FILE-MANAGER/releases/latest) |
| Windows | 64-bit | [Download EXE](https://github.com/webdevtodayjason/S3-FILE-MANAGER/releases/latest) |

## Installation

### macOS

1. Download the `.dmg` file for your architecture (Apple Silicon or Intel)
2. Open the DMG file
3. Drag the app to your Applications folder
4. Right-click the app and select "Open" (required for first launch due to code signing)

### Windows

1. Download the `.exe` installer
2. Run the installer
3. Follow the installation wizard
4. Launch from Start Menu or Desktop shortcut

## Usage

### Connecting to S3

1. Click the **Connect** button in the header
2. Enter your AWS credentials:
   - **Bucket Name**: Your S3 bucket name
   - **Region**: AWS region (e.g., `us-east-1`)
   - **Access Key ID**: Your AWS access key
   - **Secret Access Key**: Your AWS secret key
3. Click **Connect**

Your credentials are stored locally and will be remembered for future sessions.

### Browsing Files

- Click on **folders** to navigate into them
- Use the **breadcrumb navigation** to go back to parent folders
- Click on **files** to preview them in the side panel

### Uploading Files

1. Navigate to the destination folder
2. Click the **Upload** button in the toolbar
3. Select one or multiple files from the file picker
4. Files will be uploaded to the current folder

### Creating Folders

1. Navigate to where you want the new folder
2. Click the **New Folder** button
3. Enter a folder name (letters, numbers, dashes, underscores, and dots)
4. Click **Create Folder**

### Searching

- Use the **search bar** in the toolbar to filter files and folders
- Search is instant and filters as you type
- Search only filters the current folder view

### Deleting Files

1. **Single file**: Click on a file to preview it, then click **Delete**
2. **Multiple files**: Click the checkbox on each file, then click **Delete Selected**
3. Confirm deletion by typing `DELETE` in the confirmation dialog

> **Warning**: Deletions are permanent and cannot be undone!

## Security

### AWS Credentials

- Credentials are stored locally in your user data folder
- Credentials are never transmitted except directly to AWS
- Use IAM users with minimal required permissions

### Recommended IAM Policy

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:ListBucket",
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": [
        "arn:aws:s3:::your-bucket-name",
        "arn:aws:s3:::your-bucket-name/*"
      ]
    }
  ]
}
```

## Building from Source

### Prerequisites

- Node.js 18+
- npm or yarn

### Development

```bash
# Clone the repository
git clone https://github.com/webdevtodayjason/S3-FILE-MANAGER.git
cd S3-FILE-MANAGER

# Install dependencies
npm install

# Run in development mode
npm start

# Run with DevTools
npm start -- --dev
```

### Building

```bash
# Build for macOS (Apple Silicon)
npm run build:mac

# Build for Windows
npm run build:win

# Build all platforms
npm run build
```

## Tech Stack

- **Electron** - Cross-platform desktop framework
- **AWS SDK v3** - Official AWS SDK for JavaScript
- **Node.js** - JavaScript runtime

## License

MIT License - feel free to use this project for personal or commercial purposes.

---

<p align="center">
  Made with ❤️ for the AWS community
</p>
