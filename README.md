# maxaltman.com

My portfolio, built as a Mac desktop. Each project is an app that opens in a window. On a phone, the same content becomes a phone home screen.

Built with [Astro](https://astro.build) and TypeScript, and hosted on Netlify.

## See it on your computer

You need [Node.js](https://nodejs.org) and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev
```

Then open http://localhost:4321. Changes show up as you save.

Before publishing, run `pnpm build`. If a project file has a mistake, it stops and names the file and the field. The live site stays as it was.

## Add a project

1. In `src/content/projects`, copy `_example.yaml` and rename the copy, for example `my-project.yaml`. Use small letters, numbers and dashes.
2. Put its pictures in `src/content/projects/images`.
3. Fill in the file and save it.

The project then appears on the desktop, in Finder, in the Projects menu, in search and on phones. The file name becomes its link: `maxaltman.com/#my-project`.

To remove a project, delete its file.

### What you can fill in

| Field     | Needed?                     | What it does                                                                      |
| --------- | --------------------------- | --------------------------------------------------------------------------------- |
| `name`    | Yes                         | The name under the icon                                                           |
| `type`    | Yes                         | `website`, `web app`, `picture` or `report` (see below)                           |
| `link`    | Yes                         | Where the blue button goes. A full address, or `/file.pdf` for a file in `public` |
| `about`   | Yes                         | One line about the project                                                        |
| `order`   | No                          | Its position. Projects without a number go last, by name                          |
| `note`    | No                          | The sentence in the colored strip. Each type has its own default                  |
| `icon`    | No                          | A square picture. The corners are rounded for you                                 |
| `button`  | No                          | The text of the blue button. Each type has its own default                        |
| `picture` | For `web app` and `picture` | The screenshot in the window                                                      |
| `run`     | No                          | For `web app`: adds "Run it here", which loads this address                       |
| `pages`   | For `report`                | One picture per page, in order                                                    |
| `source`  | No                          | Adds "View source"                                                                |
| `video`   | No                          | Adds "Watch the video"                                                            |
| `folder`  | No                          | Its folder in Finder. Each type has its own default                               |
| `demo`    | No                          | A custom demo built in code: `random-walker` or `emoji-model`                     |

### Which type to use

- **`website`** shows the real site in the window, with a green "Live site" strip. Some sites refuse to be shown inside another page. If the window stays empty, use `picture`.
- **`web app`** shows a picture first, and can run the app in the window when asked. Good for apps that are slow to start.
- **`picture`** shows a screenshot. Good for desktop apps.
- **`report`** shows every page.

A new custom demo needs code. Add it in `src/scripts/demos`, and add its name in `src/lib/schema.ts` and `src/lib/projects.ts`.

## Change your information

Your name, photo, links, experience, education and skills are in `src/content/profile.yaml`. The page title and the description search engines show are in `src/config/index.ts`.

## Replace the résumé

Replace both files, keeping their names:

- `public/resume.pdf`, the file people download
- `src/content/images/resume.jpg`, the picture in the window

## Where things are

| Folder           | What's in it                                    |
| ---------------- | ----------------------------------------------- |
| `src/content`    | Projects and your information                   |
| `src/components` | The parts of the desktop and the phone          |
| `src/scripts`    | Windows, menus, search, phone screens and demos |
| `src/styles`     | Colors and layout                               |
| `public`         | Files served as they are                        |
