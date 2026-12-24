# Chalk Talk

A basketball and soccer play whiteboard for coaches, made for iPad and the unfolded iPhone Duo.
Draw plays with an Apple Pencil or your finger, move player markers, and animate plays step by step.

## Install on iPad or iPhone

1. Open the site in Safari.
2. Tap Share, then **Add to Home Screen**.
3. Open Chalk Talk from its icon. It runs full screen and works offline after the first visit.

## Coaching features

- **Start page**: each sport shows its teams as buttons. Tap one to select it, tap + Add team for a new one, or Edit to change the name, color (including Rainbow), mascot (Unicorn, Knight or Mustang), roster (and soccer field size). Each player has first name, last name, uniform number and nickname; whiteboard markers show initials and Game Day shows first name, initials or nickname, chosen per player. Then tap Whiteboard or Game Day. A game in progress shows at the top with a Resume button.
- **Past games** in Game Day can be opened, archived (hidden under Show archived games) or deleted.
- **Game Day setup** (per team): opponent, halves or quarters, period length, and for soccer how many play on the field (7, 9 or 11). The roster can be edited right there, and past games are listed.
- **Soccer**: each sport has its own teams, plays and samples. Soccer teams get a grass field, full or half, sized for 11 v 11, 9 v 9 or 7 v 7 with build-out lines on the small-sided fields, goalkeepers shown as square markers, formations (4-4-2, 4-3-3, 3-3-2, 2-3-1 and more), soccer sample plays and a game board with goals, halves and playing time.
- **Teams**: several teams, each with its own roster, color and plays. Copy a play to another team from the Playbook.
- **Game board**: score, team fouls and bonus, player fouls, subs, minutes played from the game clock, and a box score you can share. Basketball games default to 2 halves of 20 minutes. Points count as soon as you tap them. **Points** at the bottom shows how many baskets have no scorer: fill them in when you have time, or never. Undo keeps working after the app closes.
- **Clock**: the screen stays on during a game (iOS 18.4 or later on a Home Screen app). When time runs out the screen flashes and beeps (turn beeps off by tapping the period), then offers the next period or the end of the game. Changing period early, or starting with too few players, asks first.
- **Game screen**: score, clock, next group, court and bench on one screen. Foul, Points, Timeout, Undo and More sit at the bottom. Tap a player to sub by hand. Tap the period to fix the clock or change period. Box score, playing time, whiteboard and End game are under More.
- **Rotation plan** (basketball): pick how often to change groups (or Off). The app picks who has played least for the next group, counts down, beeps, and **Sub all** swaps everyone at once. Change picks the group by hand and Skip waits another shift. Positions only break ties. More → Rotation plan shows the rest of the game shift by shift, and it adjusts when someone is late, sits or fouls out. With group changes off, and in soccer, the app suggests one sub at a time.
- **Leagues** (per team): save each league's periods, timeouts, pressing, zone, 3-pointers and foul limit, and pick it when you start a game. More → League rules changes them for that game only. Timeouts are counted for both teams.
- **Timeout**: stops the clock, starts a timeout countdown and shows the plays you pinned (up to 6, your own or samples). Tap one to walk through it with the players on the court, or draw on a blank court. Back to game returns, and the board you had open comes back.
- **Season playing time** (Game Day page): minutes a game and starts for each player, compared with an even share of the games they came to. Whoever is furthest behind is picked first for the next starting group. Start a new season resets the count without deleting games.
- **Edit box scores**: open a past game and tap Edit to change the opponent, date, score and each player's minutes, points and fouls, or mark who wasn't there. **+ Add a past game** enters a box score for a game played without Game Day.
- **Not here and positions**: in a game, press and hold a player to mark them Not here (they stay out of the rotation and playing time; tap their name to bring them back) and set the positions they play: PG, Wing and/or Post in basketball, GK, Def, Mid and/or Fwd in soccer, with left or right if you like (no side fits both) (also in Edit team). When you sub by hand, players who share a position are shown first, with Show everyone to override. In soccer, Next sub never takes out your only GK for someone who isn't one, and the whiteboard lines players up from the keeper forward, left to right.
- **Share a team**: Edit team → Send link or Copy code (roster, color, mascot, field size, Game Day setup and, if ticked, its plays). On the other device tap the link, or use **Add a shared team** on the start page to paste the code (needed for the Home Screen app, which keeps its own storage).
- **Send link**: share a play as a link that opens in Chalk Talk and adds it to a team.
- **Home screen**: opens first, with Back to the board, new play buttons, your plays as picture cards and the sample plays. The house button in the top bar returns to it.
- **Sample plays** (Playbook → Sample plays): Horns, 1-4 high, 5-out motion, Flex, pick and roll, give and go, box and sideline inbounds, 2-3 and 1-3-1 zones, man help side, 1-2-1-1 press and press break. Change one and your own copy saves to My plays.
- **Draw a move, and the player runs it**: draw a cut, dribble or screen starting on a player and that player follows the line in the next step (the step is added for you). Draw a pass from the ball to a teammate and the ball goes to them. Turn this off in Settings.
- **Automatic play symbols**: moves you make by dragging get the standard marks drawn for you: cut arrow, dribble zigzag, screen bar and dashed pass (turn off in Settings). They also print on the play sheet.
- **Record**: tap Record, then drag players in real time (several fingers at once work) and drag the ball to pass. Tap Stop and the new step plays back with your exact timing and routes.
- **Slow motion and scrubbing**: ¼× and ½× speeds, and in Walk through a slider to move through the play frame by frame. Defenders now trail the player they guard.
- **Walk through**: full-screen court with big Back and Next buttons. Tap the court or Next to animate one step at a time during a timeout.
- **Path trails**: players leave a faint trail while a play runs (turn off in Settings).
- **Play sheet**: Playbook → Print or PDF, or Share as picture, for practice handouts.

Plays are saved on each device. Use **Playbook → Copy play code** to move a play to another device.

## Sync between devices (optional)

Chalk Talk saves everything on the device it runs on, and nothing leaves it unless you turn on sync. Sync keeps teams, rosters, plays and past games the same on every device that joins (for example, your iPad and your co-coach's phone). Settings, the board you're on and a game in progress stay on each device. Coaches you share the app with won't see your data unless you give them your sync code.

Sync uses a free Google Firebase database that you own. Set it up once:

1. Go to [console.firebase.google.com](https://console.firebase.google.com), sign in with a Google account and tap **Create a project**. Any name works (for example `chalk-talk`). Google Analytics can be turned off.
2. In the project, open **Build → Firestore Database** and tap **Create database**. Pick a location near you and **Start in production mode**.
3. Open the **Rules** tab, replace everything with the rules below and tap **Publish**.
4. Open **Project settings** (the gear) and copy the **Project ID**.
5. In Chalk Talk, on the start page tap **Sync devices → Start a new sync**, paste the Project ID and tap **Start syncing**.
6. Tap **Copy sync code** (or **Send sync code**) and get it to the other device. There, tap **Sync devices → Join with a sync code** and paste it. On a Home Screen app, paste it inside the app, since it keeps its own storage.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Chalk Talk sync: each sync code holds a long random space id, which is what lets a device in.
    match /spaces/{space}/items/{item} {
      allow read, write: if space.size() >= 20;
    }
  }
}
```

Anyone with your sync code can see and change your synced teams, so only share it with people you coach with. Turning sync off on a device keeps everything on that device. If two people change the same play at once, the later change wins.

## Files

- `index.html`: the whole app (no build step)
- `sync.js`: optional cloud sync (Firebase Cloud Firestore over REST, no SDK). The app works the same without it.
- `sw.js`: offline cache. Change `CACHE` to a new version name when you update files.
- `manifest.webmanifest`, `icons/`: home screen name and icon
