# Shayan Bot v2

Welcome to **Shayan Bot v2**! This is a powerful and customizable bot built for automating various tasks on Facebook Messenger.

## Table of Contents

- [Features](#features)
- [Installation](#installation)
- [Usage](#usage)
- [FCA Options](#fca-options)
- [Contributing](#contributing)
- [License](#license)

## Features

- Supports Facebook chat automation.
- Customizable commands and event handling.
- Supports two different FCA (Facebook Chat API) packages.
- Highly scalable and efficient for multiple users.

## Installation

To install the bot, follow these steps:

1. **Clone the repository**:
    ```bash
    git clone <your-repo-url>
    ```

2. **Navigate to the project directory**:
    ```bash
    cd <repo-folder>
    ```

3. **Install the dependencies**:
    ```bash
    npm install
    ```

4. **Start the bot**:
    ```bash
    npm start
    ```

## FCA Options

The bot uses its own built-in Messenger library, **shayan-fca** (in the `shayan-fca` folder).
Encrypted (🔒) inbox chats are handled by the `fme` folder.

## Usage

Once the bot is installed and running, you can:

- Customize commands and events in the respective directories.
- Modify configurations as per your requirements.
- Ensure you have the correct Facebook credentials for login.

## Contributing

Contributions are welcome! If you'd like to improve the bot, feel free to submit a pull request or open an issue.

## Use Policy

You may use and change this bot, but **not** for:

- spam, mass messaging or mass adding people to groups
- harassment, abuse or threats
- 18+ / sexual content, and anything involving minors
- scams, stealing accounts or cookies, or anything illegal

**Kill switch:** every copy of this bot reads [`blocklist.json`](blocklist.json) from the owner's repo
(`muji29-coder/Own`) when it starts and then every hour. If a copy is used against this policy, the owner can
add its bot account ID or its repo name there, and that copy stops itself. It only stops the program; it can't
read or change anything in your repo (no code, cookies or keys). Code: [`utils/killswitch.js`](utils/killswitch.js).

Owner: Shayan BuTt — https://www.facebook.com/profile.php?id=61575300662779

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
Parts come from other projects; see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
