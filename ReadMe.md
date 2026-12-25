# [ANSI Colors chrome extension](https://chrome.google.com/webstore/detail/hpkomngllcnigoocaolicfknnhibnmfi/)

Chrome extension that converts ANSI characters to colors on the fly / on button click for the lazy ones. Does what [ansi-html-stream][ansi-html-stream] does but within browser.

## Motivation

I once used to run [salt](https://saltstack.com/) commands with [jenkins](https://jenkins.io/), which outputs colored data by default, but it gets unreadable in a webpage! There's a [jenkins plugin for this](https://wiki.jenkins-ci.org/display/JENKINS/AnsiColor+Plugin), but I tought **why not a plugin for chrome itself?** Here it is :)

Here's a related blog post I wrote about ansi characters and colors:
[Keep saltstack colored output](https://gableroux.com/tips/2016/02/18/keep-saltstack-colored-output/)

## Usage

Open a page that contains ANSI escape codes, such as a log file, and click the extension's button. The codes are replaced by the colors and styles they stand for.

For files on your computer (`file://` pages), first open the extension's details in [chrome://extensions](chrome://extensions) and turn on **Allow access to file URLs**.

## Installation

### From the chrome webstore

[ANSI Colors chrome extension](https://chrome.google.com/webstore/detail/hpkomngllcnigoocaolicfknnhibnmfi/)

### Manually from releases page

1. Download latest zip file in [the releases tab](https://github.com/GabLeRoux/ansi-colors-chrome-extension/releases).
2. Unzip the file somewhere on your computer
3. Open [chrome://extensions](chrome://extensions)
4. Drag n drop the folder of the plugin

Have fun! :v:

## Contributing

* Pull requests are welcome! Please contribute :rocket:

## Development and requirements

1. Clone the repository
2. Open [chrome://extensions](chrome://extensions)
3. Check the Developer mode checkbox
![chrome-extensions](https://cloud.githubusercontent.com/assets/1264761/23734467/40ac4e3a-044d-11e7-8ef6-d5f3a043767a.png)
4. Hit `Load unpacked extension...` button
5. Select the `app` folder (which contains the `manifest.json` file)

There is no build step and nothing to install: `app` holds plain files. After a change, hit the reload button of the extension.

### Commands

Run the tests. They need Node.js 22 or newer and Chrome (set `CHROME` to its path if it is not found):

```bash
npm test
```

Create `ansi-colors.zip` for the chrome web store, from the last commit:

```bash
npm run package
```

## Problems? Questions?
See [issues](https://github.com/GabLeRoux/ansi-colors-chrome-extension/issues/)

## License

MIT © [Gabriel Le Breton](https://gableroux.com/)

[ansi-html-stream]: https://github.com/hughsk/ansi-html-stream
