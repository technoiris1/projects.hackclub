// The four seed projects. They go in through the same code path as the API.
// After the first run, edit projects through the API, not here.

export const seedProjects = [
  {
    slug: "crosscode",
    title: "CrossCode",
    summary: "Make iPhone apps on Windows or Linux, no Mac needed.",
    maker: "nab138",
    repo_url: "https://github.com/nab138/CrossCode",
    tags: ["iphone", "apple", "software"],
    reels: ["https://www.instagram.com/reel/Dgg8tCpRRp6/"],
    posted_at: "2026-12-03",
    body_md: `CrossCode lets you make iPhone apps on a Windows or Linux computer.

Normally you need a Mac for that. Xcode, the program Apple gives people for making iPhone apps, only runs on Macs. An iPhone also only runs apps that Apple has signed. Signing means Apple's servers stamp an app to say it is allowed to run on your phone.

## How it works

CrossCode does two jobs. First it unpacks the Xcode download into tools that work outside a Mac. Then it signs your app by talking to Apple's servers the way Xcode does.

To work out what Xcode says to those servers, nab138 used an older open-source project as the map: Sideloader, by Dadoum. Open source means anyone can read the code.

## What it took

More than 30 hours of attempts failed first. The first app went onto an iPhone about 13 months into the project.

The signing part later became the core of another project by nab138, [iloader](https://github.com/nab138/iloader). It has more than 5,600 stars on GitHub. A star is how people on GitHub save a project they like.

## Try it

CrossCode is free and open source. It is in alpha, which means it is an early version and parts of it can break. You need to bring your own copy of Xcode.

Not affiliated with Apple.`,
  },
  {
    slug: "librepods",
    title: "LibrePods",
    summary: "The AirPods features Apple keeps for iPhones, on Android and Linux.",
    maker: "kavishdevar",
    repo_url: "https://github.com/kavishdevar/librepods",
    tags: ["airpods", "android", "reverse engineering", "software"],
    reels: ["https://www.instagram.com/reel/Dgfm6q_BiAM/"],
    posted_at: "2026-12-03",
    body_md: `LibrePods brings the AirPods features that only work with Apple devices to Android and Linux.

AirPods play music from any phone. The extras are a different story. Seeing the battery of each earbud, ear detection and noise control only work with Apple devices. Ear detection is how AirPods know whether they are in your ear.

## How it works

AirPods talk to iPhones over a hidden Bluetooth channel. They ignore any phone that doesn't open with one exact message, 16 bytes long. A byte is one small piece of data, about the size of a single letter.

kavishdevar recorded a Mac talking to AirPods and caught that message. The rest of the conversation was decoded one byte at a time. Working out how something works by watching it from the outside is called reverse engineering.

## Try it

A bug in Android's Bluetooth means most phones need root for now. Root is full control over your own phone, which most phones don't give you. The bug is fixed on some newer versions of Android, and on those the app is on Google Play, where it is paid. The build on GitHub is free.

The project has about 31,000 stars on GitHub.

Not affiliated with Apple.`,
  },
  {
    slug: "capacitor-alarm-clock",
    title: "Capacitor Alarm Clock",
    summary: "An alarm clock that wakes you up by blowing itself up.",
    maker: "ArcaEge",
    repo_url: "https://github.com/ArcaEge/capacitor-alarm-clock",
    program: "Hack Club Fallout",
    tags: ["hardware", "esp32", "electronics"],
    reels: ["https://www.instagram.com/reel/DgZjKMgBPLZ/"],
    posted_at: "2026-12-01",
    body_md: `This alarm clock wakes you up by making one of its own parts burst.

## How it works

The part is a capacitor, a small electronic part that stores a little electricity. A capacitor has a plus side and a minus side. Plugged in backwards, it heats up until it bursts.

At 7 a.m. the clock sends power into a capacitor that is plugged in backwards, and the capacitor bursts. The clock holds three capacitors, one for each morning.

ArcaEge picked capacitors without a safety vent, because vented ones pop more quietly.

## What it took

A 17-year-old built it for about $24, for Hack Club Fallout. A hundred capacitors cost about $1.50, so each wake-up costs a cent and a half.

The maker calls it a high-effort joke. The smoke is nasty, so don't put one by your bed.`,
  },
  {
    slug: "comu",
    title: "Comu",
    summary: "A $6 computer that fits inside your USB port.",
    maker: "cheyao",
    repo_url: "https://github.com/cheyao/comu",
    program: "Hack Club Blueprint",
    tags: ["hardware", "risc-v", "pcb"],
    reels: ["https://www.instagram.com/reel/DgVgAjhoRh3/"],
    posted_at: "2026-11-29",
    body_md: `Comu is a computer smaller than a coin. It weighs under half a gram and fits inside a USB port.

## How it works

Comu is a RISC-V computer. RISC-V is a free, open design for the chip that does a computer's thinking.

There is no room for a plug, so the board itself is the plug. There is no room for buttons, so the edges of the board are touch buttons.

Plug it in and your laptop thinks it is a keyboard.

## What it took

Six months of work, started for Hack Club Blueprint.

Every chip runs a startup program when it gets power. The one for this chip was 12 times too big to fit, so cheyao wrote a new one from scratch.

cheyao also made the Icepi Zero.

## Try it

You can buy one for $6, or build your own from the files on GitHub.`,
  },
];
