/* Bayani Shield 2027 lessons and questions. Answers are NOT here: they live in the database (training_key). */
window.SHIELD_CONTENT={
 "modules": {
  "core-2027": {
   "title": "Core course",
   "sub": "Cybersecurity, HIPAA and digital hygiene",
   "mins": 45,
   "lessons": [
    {
     "t": "Cybersecurity",
     "sub": "Spot a scam",
     "mins": 15,
     "cards": [
      [
       "Why you are a target",
       "Attackers rarely break in. They ask someone to let them in. You hold logins for our clients, you work overnight, and you help people quickly. Scammers count on all three."
      ],
      [
       "The three signs of a scam",
       "<b>Rush:</b> \"Do this in 30 minutes or lose access.\"<br><b>Secrecy or authority:</b> \"This is the CEO. Don't tell anyone.\"<br><b>An unusual ask:</b> a code, a password, gift cards, a new bank account or a surprise file.<br>One sign means slow down. Two signs mean stop and report."
      ],
      [
       "Check the sender, not the name",
       "Anyone can type \"Microsoft Support\" as a display name. Read the full address. Look for swapped letters (micros0ft), extra words (smb-vs-login.example) and the wrong ending. If a message seems to come from a client but feels odd, contact them through the number or chat you already use. Never use the contact details inside the message."
      ],
      [
       "Passwords that hold up",
       "Long beats complicated. Use at least 14 characters, or let a password manager create one. Use a different password for every account, because one leaked site opens every account that shares its password. Never save passwords in Slack, a notebook, a sheet or a photo."
      ],
      [
       "Two-factor login",
       "The 6-digit code or the approval on your phone is the second lock. Nobody from IT, a bank, a client or SMB VS ever needs it from you. If an approval request pops up and you didn't just log in, tap Deny and report it. It means someone already has your password."
      ],
      [
       "If something goes wrong",
       "Clicked a link? Typed a password? Opened a strange file? Message Sir Rendy <b>right away</b>, even if you're not sure. Then change the password from a different device. Don't delete the message, because we need it. You won't be punished for reporting. A report in five minutes can save a client. A report the next day may not."
      ]
     ],
     "practice": {
      "kind": "flags",
      "h": "Can you spot the fake email?",
      "p": "Four things here are warning signs. Tap each one you find.",
      "items": [
       [
        "From: Microsoft Support <help@micros0ft-verify.example>",
        1,
        "Warning sign: \"micros0ft\" is spelled with a zero."
       ],
       [
        "Subject: URGENT! Your mailbox will be deleted in 30 minutes",
        1,
        "Warning sign: it rushes you so you stop thinking."
       ],
       [
        "Sent: Tuesday, 11:12 PM",
        0,
        "This one is normal. Emails can arrive any time."
       ],
       [
        "Please confirm your password and 6-digit code to keep your account.",
        1,
        "Warning sign: real support never asks for these."
       ],
       [
        "Open the attached file: Account_Fix.zip",
        1,
        "Warning sign: an attachment you did not expect."
       ]
      ]
     }
    },
    {
     "t": "HIPAA basics",
     "sub": "Patient information",
     "mins": 15,
     "cards": [
      [
       "What HIPAA is",
       "HIPAA is the US law that protects patients' health information. Clinics must follow it. So must companies that handle patient information for them, and that includes us. Every one of us takes this lesson, even if your client isn't in healthcare, because clients and tasks change."
      ],
      [
       "What counts as patient information",
       "The legal name is <b>protected health information</b>, or PHI. It is health, treatment or payment information that can be linked to a person. A name plus an appointment is PHI. So is a phone number in a patient file, a photo, an insurance ID, a voicemail or a screenshot. It counts on paper, on screen and out loud."
      ],
      [
       "Only what the task needs",
       "Open only the records your task needs. Share only the part the other person needs. Looking up a celebrity, a friend or a relative out of curiosity is a violation, even if you tell nobody. Systems keep a log of who opened what."
      ],
      [
       "Where patient information may go",
       "Use only the systems and channels the client approved. Never use personal Gmail, Messenger, Viber, personal cloud storage, a USB drive or a personal AI tool. Before you send, check the recipient's address and the attachment one more time. Most leaks are simple mistakes, not hackers."
      ],
      [
       "On the phone",
       "Confirm who you're talking to by following the client's script before you share anything. Don't confirm that someone is a patient to a caller you haven't verified. That includes a spouse, a parent or an employer. If you're unsure, say: \"Let me check with the clinic and get back to you.\""
      ],
      [
       "If patient information gets out",
       "Wrong recipient, lost phone, open screen, stolen laptop: report it to Sir Rendy <b>right away</b>. The law sets deadlines for telling the clinic and its patients, and the clock starts early. Don't try to fix it quietly, and don't investigate it yourself."
      ]
     ],
     "practice": {
      "kind": "sort",
      "h": "What counts as patient information?",
      "p": "Pick an answer for each example.",
      "items": [
       [
        "\"Maria S., knee surgery on Tuesday\"",
        1,
        "It links a name to a health detail."
       ],
       [
        "\"The clinic opens at 8 AM\"",
        0,
        "It says nothing about any patient."
       ],
       [
        "A screenshot of the appointment list, sent to a friend",
        1,
        "Names plus appointments are protected, even in a picture."
       ],
       [
        "A patient's phone number in the clinic's billing file",
        1,
        "Contact details in a patient record are protected too."
       ]
      ]
     }
    },
    {
     "t": "Digital hygiene",
     "sub": "Your setup",
     "mins": 15,
     "cards": [
      [
       "Small habits, big protection",
       "Digital hygiene is like washing your hands. Each habit takes seconds, and together they stop most problems. This lesson ends with a checklist that you do on your own computer."
      ],
      [
       "Lock it every time",
       "Press <b>Windows + L</b> (Mac: <b>Control + Command + Q</b>) whenever you stand up, even for a bio break. This matters at the office, where others walk past, and at home, where kids and visitors do. Set the screen to lock by itself after 5 minutes."
      ],
      [
       "Shared computers",
       "Use your own login. Never let the browser save a client password on a shared computer. At the end of your shift, sign out of client systems, then sign out of the computer. Closing the window is not signing out."
      ],
      [
       "Home Wi-Fi and public Wi-Fi",
       "Give your home Wi-Fi its own long password and change the router's default admin password. Keep visitors on a guest network if your router has one. Don't do client work on cafe or mall Wi-Fi. Your phone's hotspot is the safer choice."
      ],
      [
       "Updates and installs",
       "Updates close holes that attackers already know about. Restart when your computer asks you to, before or after your shift. Install only apps you need, from the official source. Never use cracked software, because it often carries password stealers. The same goes for unknown browser extensions."
      ],
      [
       "Files and AI tools",
       "Keep client files in the client's system. Clear your Downloads folder every Friday. Don't paste client or patient details into a personal AI tool. If AI would help with a task, ask Sir Rendy which tool is approved and remove names and details first."
      ]
     ],
     "practice": {
      "kind": "check",
      "h": "Clean up your setup",
      "p": "Do these now, then tick them. The checklist comes back every quarter.",
      "items": [
       [
        "Two-factor login is on",
        "For your email, Slack and every client account that offers it."
       ],
       [
        "Every account has its own password",
        "Saved in a password manager, not a notebook or chat."
       ],
       [
        "Screen locks when you step away",
        "Press Windows + L, and set auto-lock to 5 minutes."
       ],
       [
        "No client files in personal places",
        "Check Downloads, personal Gmail, Messenger and AI tools."
       ],
       [
        "Computer and browser are updated",
        "Restart if an update is waiting."
       ],
       [
        "Wi-Fi is protected",
        "At home, use your own long Wi-Fi password. At the office, use the office network."
       ]
      ]
     }
    }
   ],
   "quiz": [
    {
     "id": "core-2027:1",
     "q": "You clicked a strange link by accident. What comes first?",
     "o": [
      "Report it right away",
      "Clear your browser history",
      "Wait and see if anything happens"
     ]
    },
    {
     "id": "core-2027:2",
     "q": "An approval request pops up on your phone, but you didn't log in. What do you do?",
     "o": [
      "Tap Approve so it goes away",
      "Tap Deny and report it",
      "Ignore it until your next shift"
     ]
    },
    {
     "id": "core-2027:3",
     "q": "Which password is the safest choice?",
     "o": [
      "Your pet's name with a number and a symbol",
      "A long, unique one from a password manager",
      "One strong password used on every account"
     ]
    },
    {
     "id": "core-2027:4",
     "q": "A client emails you a new bank account for payments and says it's urgent. What do you do?",
     "o": [
      "Update it now, because clients come first",
      "Call the client on the number you already have",
      "Reply to the email and ask if it is real"
     ]
    },
    {
     "id": "core-2027:5",
     "q": "The display name says \"Microsoft Support\". What should you check?",
     "o": [
      "Whether the email greets you by your name",
      "Whether the logo looks sharp and correct",
      "The full email address behind the name"
     ]
    },
    {
     "id": "core-2027:6",
     "q": "Which of these is patient information?",
     "o": [
      "The clinic's public address",
      "A name on an appointment list",
      "The clinic's opening hours"
     ]
    },
    {
     "id": "core-2027:7",
     "q": "A friend asks if a celebrity visited your client's clinic. What do you do?",
     "o": [
      "Say yes or no only, without giving any details",
      "Don't look it up, and say you can't discuss patients",
      "Look it up, but don't tell your friend the answer"
     ]
    },
    {
     "id": "core-2027:8",
     "q": "You need help with a patient record. What do you post in Slack?",
     "o": [
      "Only the detail needed, in the approved channel",
      "The patient's name and birthday, in a private message",
      "The full record, so nobody has to ask again"
     ]
    },
    {
     "id": "core-2027:9",
     "q": "A caller says she is a patient's wife and asks for his results. What do you do?",
     "o": [
      "Share only the good news to calm her",
      "Follow the client's verification script first",
      "Share them, because she is close family"
     ]
    },
    {
     "id": "core-2027:10",
     "q": "You sent a patient file to the wrong person. What do you do?",
     "o": [
      "Report it now and follow instructions",
      "Wait to see if they even open it",
      "Ask them to delete it and move on"
     ]
    },
    {
     "id": "core-2027:11",
     "q": "Can you paste a client's patient list into a personal AI tool?",
     "o": [
      "No, never",
      "Yes, if you delete the chat after",
      "Yes, if it saves the client time"
     ]
    },
    {
     "id": "core-2027:12",
     "q": "You leave your desk for two minutes. What do you do?",
     "o": [
      "Turn off the monitor",
      "Lock the screen",
      "Leave it, since it's short"
     ]
    },
    {
     "id": "core-2027:13",
     "q": "A coworker asks to use your login for one task. What do you say?",
     "o": [
      "Yes, but I'll change it after",
      "No, please request your own access",
      "Yes, if you do it while I watch"
     ]
    },
    {
     "id": "core-2027:14",
     "q": "Your internet at home is down and a cafe is nearby. What is safest for client work?",
     "o": [
      "Use a neighbor's open Wi-Fi",
      "Use the cafe's free Wi-Fi",
      "Use your phone's hotspot"
     ]
    },
    {
     "id": "core-2027:15",
     "q": "You finished your shift on a shared computer. What comes last?",
     "o": [
      "Sign out of client systems and the computer",
      "Leave it on for whoever works next",
      "Close the browser window and turn off the light"
     ]
    }
   ]
  },
  "2027-02": {
   "title": "Share only what's needed",
   "sub": "The minimum necessary rule",
   "mins": 10,
   "lessons": [
    {
     "t": "Share only what's needed",
     "sub": "The minimum necessary rule",
     "mins": 10,
     "cards": [
      [
       "The rule in one line",
       "Use, open and share the least information that gets the task done. HIPAA calls this <b>minimum necessary</b>. It's a good rule for every client, not only clinics."
      ],
      [
       "Before you share, ask three things",
       "Who needs this? Which part do they need? Is this the approved place? If you can't answer all three, stop and ask."
      ],
      [
       "Screenshots share too much",
       "A screenshot shows everything on screen: other patients, open tabs and chat messages. Crop it to the part that matters and cover names. Better still, describe the problem in words and give the record number the client uses."
      ],
      [
       "Try it",
       "You're asking a teammate why a bill won't save. Too much: a full-screen shot of the patient's chart. Just enough: \"Claim screen shows error 402 on Save, record ending 118.\""
      ]
     ]
    }
   ],
   "quiz": [
    {
     "id": "2027-02:1",
     "q": "What does \"minimum necessary\" mean?",
     "o": [
      "Share only when a manager is online",
      "Share as few files as possible each day",
      "Share the least that gets the task done"
     ]
    },
    {
     "id": "2027-02:2",
     "q": "You need help with an error on a patient's bill. What do you send?",
     "o": [
      "The patient's name, birthday and the error",
      "A full-screen shot of the patient's chart",
      "The error message and the record number"
     ]
    },
    {
     "id": "2027-02:3",
     "q": "What should you do before you send a screenshot?",
     "o": [
      "Send it twice so it arrives",
      "Save it to your personal Drive",
      "Crop it and cover names"
     ]
    },
    {
     "id": "2027-02:4",
     "q": "A teammate on another client asks to see a patient list \"to learn\". What do you do?",
     "o": [
      "Share it with a reminder to keep it private",
      "Say no, since they don't need it for their work",
      "Share it, since we're one company"
     ]
    },
    {
     "id": "2027-02:5",
     "q": "You can open every record in the system. Which may you open?",
     "o": [
      "Any, since you have access",
      "Only those your task needs",
      "Any, if you don't change them"
     ]
    }
   ]
  },
  "2027-03": {
   "title": "Your screen and your space",
   "sub": "Screen locks, shared PCs and home Wi-Fi",
   "mins": 10,
   "lessons": [
    {
     "t": "Your screen and your space",
     "sub": "Screen locks, shared PCs and home Wi-Fi",
     "mins": 10,
     "cards": [
      [
       "People can see and hear you",
       "Many leaks need no hacking. Someone reads your screen, hears your call or finds your notes. Look around your desk. Who could see or hear client information right now?"
      ],
      [
       "At the office",
       "Lock your screen when you stand up. Keep your voice low on calls that mention names. Don't write passwords or patient details on paper. If you must take a note, shred it before you go home."
      ],
      [
       "Working from home",
       "Pick a spot where family can't read your screen. Use a headset. Don't let anyone borrow the computer you use for work, even for homework. Keep smart speakers out of the room when you take calls."
      ],
      [
       "Secure your router",
       "Change the default admin password, use WPA2 or WPA3 security, and give the Wi-Fi a long password. The router's app or the sticker under it tells you where to log in."
      ]
     ]
    }
   ],
   "quiz": [
    {
     "id": "2027-03:1",
     "q": "Your nephew needs a computer for homework, and yours is free. What do you do?",
     "o": [
      "Don't lend the work computer",
      "Let him use it in a guest browser window",
      "Let him use it while you sit beside him"
     ]
    },
    {
     "id": "2027-03:2",
     "q": "You wrote a patient's number on paper during a call. What happens to it after?",
     "o": [
      "Keep it in your drawer for next time",
      "Shred it before you go home",
      "Crumple it and put it in the trash"
     ]
    },
    {
     "id": "2027-03:3",
     "q": "Which home Wi-Fi setup is safest?",
     "o": [
      "The password printed on the router",
      "WPA2 or WPA3 with your own long password",
      "No password, but a hidden network name"
     ]
    },
    {
     "id": "2027-03:4",
     "q": "You take a call about a patient in a room with others. What helps most?",
     "o": [
      "Spell the name so it's only said once",
      "Put it on speaker to finish faster",
      "Use a headset and keep names low"
     ]
    },
    {
     "id": "2027-03:5",
     "q": "How do you lock a Windows computer fast?",
     "o": [
      "Ctrl + S",
      "Windows + L",
      "Alt + Tab"
     ]
    }
   ]
  },
  "2027-04": {
   "title": "Phishing, level two",
   "sub": "Fake invoices, fake bosses, fake logins",
   "mins": 10,
   "lessons": [
    {
     "t": "Phishing, level two",
     "sub": "Fake invoices, fake bosses, fake logins",
     "mins": 10,
     "cards": [
      [
       "Scams now look professional",
       "Bad grammar used to give scams away. AI now writes them perfectly. So judge what the message <b>asks for</b>, not how it's written."
      ],
      [
       "The fake boss",
       "\"Are you free? I need a favor, keep it between us.\" It then becomes gift cards, a payment or a file. Sir Rendy and your client will never ask for gift cards or for secrecy. Check using a contact you already have."
      ],
      [
       "The fake login page",
       "A link opens a perfect copy of a login page. Your password manager is a good detector: if it doesn't offer to fill in your password, the address may be wrong. Type the address yourself or use your bookmark."
      ],
      [
       "The helpful caller",
       "Voices can be copied from a short clip. If someone calls with an urgent request, hang up and call back on the number you already have. A real client will understand."
      ]
     ],
     "practice": {
      "kind": "check",
      "h": "Clean up your setup",
      "p": "Do these now, then tick them. The checklist comes back every quarter.",
      "items": [
       [
        "Two-factor login is on",
        "For your email, Slack and every client account that offers it."
       ],
       [
        "Every account has its own password",
        "Saved in a password manager, not a notebook or chat."
       ],
       [
        "Screen locks when you step away",
        "Press Windows + L, and set auto-lock to 5 minutes."
       ],
       [
        "No client files in personal places",
        "Check Downloads, personal Gmail, Messenger and AI tools."
       ],
       [
        "Computer and browser are updated",
        "Restart if an update is waiting."
       ],
       [
        "Wi-Fi is protected",
        "At home, use your own long Wi-Fi password. At the office, use the office network."
       ]
      ]
     }
    }
   ],
   "quiz": [
    {
     "id": "2027-04:1",
     "q": "What is the best way to judge a suspicious message?",
     "o": [
      "Look for spelling and grammar mistakes",
      "Look for a company logo and signature",
      "Look at what it asks you to do"
     ]
    },
    {
     "id": "2027-04:2",
     "q": "\"This is Sir Rendy. Buy gift cards and keep it a secret.\" What do you do?",
     "o": [
      "Reply and ask for more details",
      "Check with him on Slack, then report it",
      "Buy one card first to be safe"
     ]
    },
    {
     "id": "2027-04:3",
     "q": "Your password manager doesn't fill in a login page it usually fills. What might that mean?",
     "o": [
      "The internet is slow",
      "The page may be a fake",
      "The password has expired"
     ]
    },
    {
     "id": "2027-04:4",
     "q": "Someone with your client's voice calls for an urgent transfer. What do you do?",
     "o": [
      "Ask them their birthday to confirm",
      "Do it, because you know the voice",
      "Hang up and call back on a known number"
     ]
    },
    {
     "id": "2027-04:5",
     "q": "What's the safest way to open your client's portal?",
     "o": [
      "Your own bookmark",
      "The first ad in a search",
      "The link in a new email"
     ]
    }
   ]
  },
  "2027-05": {
   "title": "Passwords and logins",
   "sub": "Managers, codes and shared accounts",
   "mins": 10,
   "lessons": [
    {
     "t": "Passwords and logins",
     "sub": "Managers, codes and shared accounts",
     "mins": 10,
     "cards": [
      [
       "One leak, many doors",
       "When a shopping site leaks, attackers try the same email and password on Gmail, Slack and banks within hours. A different password for each account stops that."
      ],
      [
       "Let a manager remember",
       "A password manager creates and stores long passwords, so you remember only one. Make that one a sentence only you would think of, at least 16 characters long. Turn on two-factor login for the manager itself."
      ],
      [
       "Better codes",
       "An authenticator app is safer than a text message, because phone numbers can be stolen. Save your backup codes in the password manager, not in your photos."
      ],
      [
       "Client logins",
       "If a client gives the team one shared login, ask Sir Rendy to request separate ones. When you move to another client or leave, your access must be removed. Tell us about any account that still works when it shouldn't."
      ]
     ]
    }
   ],
   "quiz": [
    {
     "id": "2027-05:1",
     "q": "Why should each account have a different password?",
     "o": [
      "It lets you skip two-factor login",
      "One leaked site won't open the others",
      "It makes each password easier to remember"
     ]
    },
    {
     "id": "2027-05:2",
     "q": "Which second step is stronger?",
     "o": [
      "A code sent by text message",
      "A code from an authenticator app",
      "A security question about your school"
     ]
    },
    {
     "id": "2027-05:3",
     "q": "Where do your backup codes belong?",
     "o": [
      "In a message to yourself",
      "In your phone's photo gallery",
      "In your password manager"
     ]
    },
    {
     "id": "2027-05:4",
     "q": "You moved to a new client, but your old login still works. What do you do?",
     "o": [
      "Keep it in case they need you",
      "Report it so it can be removed",
      "Log in once to see what changed"
     ]
    },
    {
     "id": "2027-05:5",
     "q": "What makes the best master password?",
     "o": [
      "A short word with symbols in it",
      "Your work password plus the year",
      "A long sentence only you would think of"
     ]
    }
   ]
  },
  "2027-06": {
   "title": "Patient rights and phone calls",
   "sub": "Who may know what",
   "mins": 10,
   "lessons": [
    {
     "t": "Patient rights and phone calls",
     "sub": "Who may know what",
     "mins": 10,
     "cards": [
      [
       "Patients have rights",
       "Under HIPAA, patients can ask to see their records, ask for corrections and ask how their information was shared. You don't decide these requests. You pass them to the clinic quickly, because the clinic has deadlines."
      ],
      [
       "Verify, then talk",
       "Follow the client's script to verify the caller. If they fail, don't give hints like \"Is it the one on Mango Street?\" Offer to have the clinic call the number on file."
      ],
      [
       "Voicemail and texts",
       "Leave only your name, the clinic's name and a callback number, unless the client's policy says otherwise. Never leave results, a diagnosis or a reason for the visit."
      ],
      [
       "Requests from others",
       "Police, lawyers, employers and insurers may call and sound official. Don't confirm anything. Take their name, number and request, then pass it to the clinic."
      ]
     ]
    }
   ],
   "quiz": [
    {
     "id": "2027-06:1",
     "q": "A patient asks for a copy of her records. What do you do?",
     "o": [
      "Email her everything you can see",
      "Pass it to the clinic right away",
      "Tell her that it isn't allowed"
     ]
    },
    {
     "id": "2027-06:2",
     "q": "What is safe to leave on a voicemail?",
     "o": [
      "The reason for the visit, spoken slowly",
      "Your name, the clinic and a callback number",
      "The test result, if it is normal"
     ]
    },
    {
     "id": "2027-06:3",
     "q": "A caller fails verification. What do you do?",
     "o": [
      "Offer a callback to the number on file",
      "Give a small hint to help them",
      "Accept it if they sound honest"
     ]
    },
    {
     "id": "2027-06:4",
     "q": "A lawyer calls and demands a patient's file. What do you do?",
     "o": [
      "Take the details and pass them to the clinic",
      "Confirm only that the person is a patient",
      "Send it, because lawyers have authority"
     ]
    },
    {
     "id": "2027-06:5",
     "q": "A patient says her address is wrong in the record. What do you do?",
     "o": [
      "Change it without verifying the caller",
      "Tell her to bring it up at her next visit",
      "Follow the client's process for corrections"
     ]
    }
   ]
  },
  "2027-07": {
   "title": "Safe use of AI tools",
   "sub": "What you can and can't paste",
   "mins": 10,
   "lessons": [
    {
     "t": "Safe use of AI tools",
     "sub": "What you can and can't paste",
     "mins": 10,
     "cards": [
      [
       "Treat AI like a stranger who helps",
       "AI is useful for drafts, formulas and explanations. But what you paste leaves your computer. With a personal account, assume that others could keep or see it."
      ],
      [
       "Never paste these",
       "Patient details, client customer lists, contracts, passwords, bank or card numbers, or screenshots of client systems."
      ],
      [
       "Remove the details first",
       "Instead of pasting the real message, write: \"Draft a polite reply to a customer whose delivery is late.\" Add the real name yourself, in the client's system."
      ],
      [
       "Check the answer",
       "AI can be confident and wrong. Check facts, numbers and links before you use them. You're responsible for what you send. Some clients don't allow AI at all, so ask first."
      ]
     ],
     "practice": {
      "kind": "check",
      "h": "Clean up your setup",
      "p": "Do these now, then tick them. The checklist comes back every quarter.",
      "items": [
       [
        "Two-factor login is on",
        "For your email, Slack and every client account that offers it."
       ],
       [
        "Every account has its own password",
        "Saved in a password manager, not a notebook or chat."
       ],
       [
        "Screen locks when you step away",
        "Press Windows + L, and set auto-lock to 5 minutes."
       ],
       [
        "No client files in personal places",
        "Check Downloads, personal Gmail, Messenger and AI tools."
       ],
       [
        "Computer and browser are updated",
        "Restart if an update is waiting."
       ],
       [
        "Wi-Fi is protected",
        "At home, use your own long Wi-Fi password. At the office, use the office network."
       ]
      ]
     }
    }
   ],
   "quiz": [
    {
     "id": "2027-07:1",
     "q": "Which prompt is safe for an AI tool?",
     "o": [
      "\"Clean up this customer list: ...\"",
      "\"Summarize this patient's chart: ...\"",
      "\"Draft a polite reply about a late delivery\""
     ]
    },
    {
     "id": "2027-07:2",
     "q": "You want AI to help with a client task. What comes first?",
     "o": [
      "Use it only on your phone",
      "Check if the client allows it",
      "Use it, then tell the client"
     ]
    },
    {
     "id": "2027-07:3",
     "q": "AI gives you a statistic for a client report. What do you do?",
     "o": [
      "Use it, because AI has read everything",
      "Use it, but round the number",
      "Check it against a real source"
     ]
    },
    {
     "id": "2027-07:4",
     "q": "Is a screenshot of a client system okay to upload to AI?",
     "o": [
      "Yes, because it isn't text",
      "Yes, if it is a small part",
      "No, it shares what's on the screen"
     ]
    },
    {
     "id": "2027-07:5",
     "q": "Who is responsible for a message that AI drafted and you sent?",
     "o": [
      "You are",
      "Nobody is",
      "The AI company is"
     ]
    }
   ]
  },
  "2027-08": {
   "title": "Report it fast",
   "sub": "What to do in the first five minutes",
   "mins": 10,
   "lessons": [
    {
     "t": "Report it fast",
     "sub": "What to do in the first five minutes",
     "mins": 10,
     "cards": [
      [
       "What to report",
       "A strange link you clicked. A file sent to the wrong person. A lost phone or laptop. An approval request you didn't start. A coworker's open screen. Your own mistake. Anything that feels off."
      ],
      [
       "The first five minutes",
       "<b>1.</b> Stop what you're doing. <b>2.</b> Message or call Sir Rendy. <b>3.</b> If you think there's a virus, turn off Wi-Fi but leave the computer on. <b>4.</b> Change the password from another device. <b>5.</b> Keep the email, file or screen as it is."
      ],
      [
       "What to say",
       "Say what happened, when, which client and which account. Add what you've done since. A short message is fine: \"11:40 PM, Beltline. I emailed a file to the wrong address. I have not contacted them.\""
      ],
      [
       "Why speed matters",
       "A clinic may have to notify patients within legal deadlines. A stolen password can be used within minutes. Nobody gets in trouble for reporting fast. Hiding it is what causes real damage."
      ]
     ]
    }
   ],
   "quiz": [
    {
     "id": "2027-08:1",
     "q": "You think your computer has a virus. What do you do with it?",
     "o": [
      "Delete anything that looks strange",
      "Restart it a few times",
      "Turn off Wi-Fi and leave it on"
     ]
    },
    {
     "id": "2027-08:2",
     "q": "Which report is the most useful?",
     "o": [
      "\"Something weird happened, please call\"",
      "\"Hi, are you there? I have a question\"",
      "\"11:40 PM, Beltline, file sent to wrong email\""
     ]
    },
    {
     "id": "2027-08:3",
     "q": "You're only half sure that something is wrong. What do you do?",
     "o": [
      "Wait until you're sure",
      "Ask your friends in a group chat",
      "Report it anyway"
     ]
    },
    {
     "id": "2027-08:4",
     "q": "Where should you change a stolen password?",
     "o": [
      "On a different, clean device",
      "Nowhere, since it's too late",
      "On the same computer, quickly"
     ]
    },
    {
     "id": "2027-08:5",
     "q": "You received a scam email. Should you delete it?",
     "o": [
      "No, keep it and report it",
      "Yes, after forwarding it to a friend",
      "Yes, right away"
     ]
    }
   ]
  },
  "2027-09": {
   "title": "Phones, laptops and travel",
   "sub": "Devices outside your desk",
   "mins": 10,
   "lessons": [
    {
     "t": "Phones, laptops and travel",
     "sub": "Devices outside your desk",
     "mins": 10,
     "cards": [
      [
       "Your phone is a work key",
       "It approves logins and gets codes, so protect it like one. Use a 6-digit PIN or longer, plus fingerprint or face. Hide message previews on the lock screen."
      ],
      [
       "Lost or stolen",
       "Report it right away, even before you finish looking for it. Then use Find My Device (Android) or Find My (iPhone) to lock or erase it. Turn those on today, because you can't do it after the phone is gone."
      ],
      [
       "On the road",
       "Don't leave a laptop in a car or on a cafe table. Use your own charger and plug, not a public USB port. Use your hotspot instead of public Wi-Fi."
      ],
      [
       "Apps and permissions",
       "Install only from Google Play or the App Store. Never install an app from a link in a text or chat. If a flashlight app wants your contacts and messages, remove it."
      ]
     ]
    }
   ],
   "quiz": [
    {
     "id": "2027-09:1",
     "q": "You can't find your phone. When do you report it?",
     "o": [
      "After you check for a day",
      "Right away",
      "Only if it had work files on it"
     ]
    },
    {
     "id": "2027-09:2",
     "q": "Why should you hide message previews on the lock screen?",
     "o": [
      "It saves you mobile data",
      "Others can read your codes there",
      "It makes the phone run faster"
     ]
    },
    {
     "id": "2027-09:3",
     "q": "A text says to install a \"bank update\" from a link. What do you do?",
     "o": [
      "Delete nothing, don't tap, and report it",
      "Install it, because banks update often",
      "Install it, then check the bank"
     ]
    },
    {
     "id": "2027-09:4",
     "q": "When should you turn on Find My Device?",
     "o": [
      "When you travel abroad",
      "When the phone is lost",
      "Today"
     ]
    },
    {
     "id": "2027-09:5",
     "q": "Which is safest for charging in a public place?",
     "o": [
      "Any free USB port",
      "Your own charger and plug",
      "A cable someone lends you"
     ]
    }
   ]
  },
  "2027-10": {
   "title": "Cybersecurity awareness month",
   "sub": "Three examples, and what stops them",
   "mins": 10,
   "lessons": [
    {
     "t": "Cybersecurity awareness month",
     "sub": "Three examples, and what stops them",
     "mins": 10,
     "cards": [
      [
       "Example 1: the tired click",
       "At 4 AM, an agent approves a login request just to stop the buzzing. The attacker was sending requests over and over. <b>What stops it:</b> deny, report and change the password."
      ],
      [
       "Example 2: the wrong Anna",
       "A file for Anna Cruz goes to Anna Cruzado, because the email address filled in by itself. <b>What stops it:</b> read the full address and open the attachment once before you send."
      ],
      [
       "Example 3: the kind coworker",
       "An agent lends her login so a teammate can finish on time. Records are changed, and the log shows her name. <b>What stops it:</b> each person uses their own access."
      ],
      [
       "Your overnight risk",
       "You're most likely to slip when you're tired, rushed or about to log out. Build one habit for those moments: pause for ten seconds before you approve, send or click."
      ]
     ],
     "practice": {
      "kind": "check",
      "h": "Clean up your setup",
      "p": "Do these now, then tick them. The checklist comes back every quarter.",
      "items": [
       [
        "Two-factor login is on",
        "For your email, Slack and every client account that offers it."
       ],
       [
        "Every account has its own password",
        "Saved in a password manager, not a notebook or chat."
       ],
       [
        "Screen locks when you step away",
        "Press Windows + L, and set auto-lock to 5 minutes."
       ],
       [
        "No client files in personal places",
        "Check Downloads, personal Gmail, Messenger and AI tools."
       ],
       [
        "Computer and browser are updated",
        "Restart if an update is waiting."
       ],
       [
        "Wi-Fi is protected",
        "At home, use your own long Wi-Fi password. At the office, use the office network."
       ]
      ]
     }
    }
   ],
   "quiz": [
    {
     "id": "2027-10:1",
     "q": "Login requests keep buzzing your phone at 4 AM. What do you do?",
     "o": [
      "Deny them all, report it and change your password",
      "Turn off your phone until morning",
      "Approve one so that the buzzing stops"
     ]
    },
    {
     "id": "2027-10:2",
     "q": "What prevents most wrong-recipient emails?",
     "o": [
      "Reading the full address before sending",
      "Sending from your phone",
      "Adding a warning at the bottom"
     ]
    },
    {
     "id": "2027-10:3",
     "q": "Changes were made under your login by a teammate. Whose name is in the log?",
     "o": [
      "Yours",
      "Nobody's",
      "Your teammate's"
     ]
    },
    {
     "id": "2027-10:4",
     "q": "When are you most likely to make a security mistake?",
     "o": [
      "When you're tired or rushed",
      "At the start of the week",
      "When a client is online"
     ]
    },
    {
     "id": "2027-10:5",
     "q": "What's the ten-second habit?",
     "o": [
      "Wait ten seconds before you report",
      "Pause before you approve, send or click",
      "Count to ten before you log out"
     ]
    }
   ]
  },
  "2027-11": {
   "title": "Holiday scams",
   "sub": "Deliveries, bonuses and donations",
   "mins": 10,
   "lessons": [
    {
     "t": "Holiday scams",
     "sub": "Deliveries, bonuses and donations",
     "mins": 10,
     "cards": [
      [
       "Scam season",
       "Attackers like November and December. People expect parcels, bonuses and sales, and offices have fewer staff."
      ],
      [
       "Fake deliveries",
       "\"Your parcel is on hold. Pay a small fee.\" Open the courier's app yourself, or check the shop where you ordered. Don't tap the link."
      ],
      [
       "Fake bonus and payroll messages",
       "A message says to \"confirm your GCash or bank details to get your year-end bonus.\" We never ask for this by link. Your payout details are updated only inside the SMB portal."
      ],
      [
       "Client-side scams",
       "Watch for changed invoices, new suppliers and urgent year-end payments. Check any new payment details by calling a number you already have, even if it delays things."
      ]
     ]
    }
   ],
   "quiz": [
    {
     "id": "2027-11:1",
     "q": "A text says your parcel is on hold until you pay ₱50. What do you do?",
     "o": [
      "Pay, because it's only ₱50",
      "Reply to ask which parcel",
      "Check in the courier's own app"
     ]
    },
    {
     "id": "2027-11:2",
     "q": "A link asks for your GCash details to release your bonus. What do you do?",
     "o": [
      "Send your details by chat instead",
      "Fill it in before the deadline",
      "Don't open it, and report it"
     ]
    },
    {
     "id": "2027-11:3",
     "q": "A supplier emails new bank details on December 20. What do you do?",
     "o": [
      "Reply to the email to confirm",
      "Call the supplier on a known number",
      "Pay now so the books can close"
     ]
    },
    {
     "id": "2027-11:4",
     "q": "Why do scams go up during the holidays?",
     "o": [
      "Passwords expire in December",
      "People expect parcels and are in a rush",
      "Banks turn off their security"
     ]
    },
    {
     "id": "2027-11:5",
     "q": "A charity asks for donations through a link in a chat. What is safest?",
     "o": [
      "Donate a small amount to test it",
      "Forward it to others to check",
      "Go to the charity's official site yourself"
     ]
    }
   ]
  },
  "2027-12": {
   "title": "Year-end cleanup",
   "sub": "Close out 2027 safely",
   "mins": 10,
   "lessons": [
    {
     "t": "Year-end cleanup",
     "sub": "Close out 2027 safely",
     "mins": 10,
     "cards": [
      [
       "Clear old files",
       "Delete client files from Downloads, Desktop and chats. Then empty the Recycle Bin. Ask before you delete anything from a client's own system, because some records must be kept for years."
      ],
      [
       "Clear old access",
       "List every client account you can open. Tell Sir Rendy about any that you no longer need. Remove old devices from your email and Slack."
      ],
      [
       "Before the holiday break",
       "Sign out of client systems, update your computer, shut it down and lock it away. Set an away message that doesn't say your home will be empty."
      ],
      [
       "What you did this year",
       "You learned to spot scams, protect patients and report fast. The core course returns in January. Until then, remember three words: pause, check, report."
      ]
     ]
    }
   ],
   "quiz": [
    {
     "id": "2027-12:1",
     "q": "Where do forgotten client files usually hide?",
     "o": [
      "On the office printer's tray",
      "In the client's own system",
      "Downloads, Desktop and chats"
     ]
    },
    {
     "id": "2027-12:2",
     "q": "Should you delete old records from a client's system?",
     "o": [
      "Not without asking the client",
      "Yes, everything older than a year",
      "Yes, if you made the record"
     ]
    },
    {
     "id": "2027-12:3",
     "q": "You find an account from a past client. What do you do?",
     "o": [
      "Report it so that access is removed",
      "Keep it for next year",
      "Change its password"
     ]
    },
    {
     "id": "2027-12:4",
     "q": "What should an away message leave out?",
     "o": [
      "When you will be back at work",
      "Who to contact while you're out",
      "That you'll be away from home"
     ]
    },
    {
     "id": "2027-12:5",
     "q": "Which three words sum up the year?",
     "o": [
      "Save, copy, send",
      "Pause, check, report",
      "Click, share, forget"
     ]
    }
   ]
  }
 },
 "weekly": {
  "2027-01-11": {
   "id": "w:2027-01-11",
   "q": "A caller says he's from the client's IT team. He asks for the 6-digit code that just arrived on your phone. What do you do?",
   "o": [
    "Give it, since he is from IT",
    "Ask him to email you, then send it",
    "Refuse, end the call and report it"
   ]
  },
  "2027-01-18": {
   "id": "w:2027-01-18",
   "q": "You're about to take a bio break with a patient record open. What do you do?",
   "o": [
    "Minimize the window",
    "Lock the screen first",
    "Turn the monitor away"
   ]
  },
  "2027-01-25": {
   "id": "w:2027-01-25",
   "q": "A Slack message from a \"new teammate\" asks for the client's password. What do you do?",
   "o": [
    "Share it so they can start working",
    "Send half now and half later",
    "Don't share it, and check with Sir Rendy"
   ]
  },
  "2027-02-01": {
   "id": "w:2027-02-01",
   "q": "You find a USB drive near the office door. What do you do?",
   "o": [
    "Plug it in to find the owner",
    "Take it home and check it there",
    "Hand it over without plugging it in"
   ]
  },
  "2027-02-08": {
   "id": "w:2027-02-08",
   "q": "An email says your mailbox is full and gives a link to fix it. What do you do?",
   "o": [
    "Click the link before you lose mail",
    "Open your mailbox settings yourself",
    "Forward it to a coworker to try"
   ]
  },
  "2027-02-15": {
   "id": "w:2027-02-15",
   "q": "You need to send a file to the client, and the address fills in by itself. What next?",
   "o": [
    "Send it, because autofill is accurate",
    "Send it to two addresses to be safe",
    "Read the full address, then send"
   ]
  },
  "2027-02-22": {
   "id": "w:2027-02-22",
   "q": "Your browser offers to save a client password on a shared office PC. What do you pick?",
   "o": [
    "Save it",
    "Remind me later",
    "Never save"
   ]
  },
  "2027-03-01": {
   "id": "w:2027-03-01",
   "q": "A patient's employer calls to ask if she visited the clinic. What do you say?",
   "o": [
    "\"No, she wasn't here today\"",
    "\"I can't share any information\"",
    "\"Yes, but I can't say why\""
   ]
  },
  "2027-03-08": {
   "id": "w:2027-03-08",
   "q": "You typed your password into a page that now looks fake. What comes first?",
   "o": [
    "Report it and change the password",
    "Type a wrong password to confuse them",
    "Close the page and forget it"
   ]
  },
  "2027-03-15": {
   "id": "w:2027-03-15",
   "q": "Your computer asks to restart for an update in the middle of a task. What do you do?",
   "o": [
    "Click \"Later\" every day this month",
    "Save, then restart at the end of your shift",
    "Turn off updates so it stops asking"
   ]
  },
  "2027-03-22": {
   "id": "w:2027-03-22",
   "q": "A teammate walks away and leaves a client system open. What do you do?",
   "o": [
    "Take a photo and post it",
    "Lock it and remind them kindly",
    "Leave it, since it isn't yours"
   ]
  },
  "2027-03-29": {
   "id": "w:2027-03-29",
   "q": "You want to finish work at a mall with free Wi-Fi. What do you do?",
   "o": [
    "Use the free Wi-Fi quickly",
    "Use your phone's hotspot",
    "Ask a guard if the Wi-Fi is safe"
   ]
  },
  "2027-04-05": {
   "id": "w:2027-04-05",
   "q": "A client asks you to send patient files to her personal Gmail. What do you do?",
   "o": [
    "Offer the approved way and ask Sir Rendy",
    "Send them, since she is the client",
    "Send them with a password in the email"
   ]
  },
  "2027-04-12": {
   "id": "w:2027-04-12",
   "q": "Your phone asks you to approve a login that you didn't start. What do you do?",
   "o": [
    "Deny it and report it",
    "Ignore it and go back to work",
    "Approve it to stop the alert"
   ]
  },
  "2027-04-19": {
   "id": "w:2027-04-19",
   "q": "You see your cousin's name on the clinic's schedule. What do you do?",
   "o": [
    "Open her file to see if she is okay",
    "Message her to say hello",
    "Do only your task and tell no one"
   ]
  },
  "2027-04-26": {
   "id": "w:2027-04-26",
   "q": "A pop-up says you have 5 viruses and must call a number. What do you do?",
   "o": [
    "Close the browser and report it",
    "Call the number to be safe",
    "Download the cleaner it offers"
   ]
  },
  "2027-05-03": {
   "id": "w:2027-05-03",
   "q": "Someone at the office door says he's here to fix the internet. What do you do?",
   "o": [
    "Ask who sent him and confirm it first",
    "Let him in, because he has tools",
    "Give him the Wi-Fi password only"
   ]
  },
  "2027-05-10": {
   "id": "w:2027-05-10",
   "q": "You want to remember a new client password. Where does it go?",
   "o": [
    "In your phone's notes app",
    "In a password manager",
    "On paper under the keyboard"
   ]
  },
  "2027-05-17": {
   "id": "w:2027-05-17",
   "q": "A coworker posts a photo of the office, and a screen is visible. What do you do?",
   "o": [
    "Ask them to take it down, and report it",
    "React to the photo with a heart",
    "Zoom in to see what it shows"
   ]
  },
  "2027-05-24": {
   "id": "w:2027-05-24",
   "q": "You get an email with an invoice you weren't expecting. What do you do?",
   "o": [
    "Don't open it. Check with the sender another way",
    "Open it to see what it's for",
    "Print it and open it on another PC"
   ]
  },
  "2027-05-31": {
   "id": "w:2027-05-31",
   "q": "You're leaving a voicemail for a patient. What do you say?",
   "o": [
    "Your name, the clinic and a callback number",
    "That her follow-up surgery is confirmed",
    "That the lab results came back fine"
   ]
  },
  "2027-06-07": {
   "id": "w:2027-06-07",
   "q": "An app you installed wants access to your messages and contacts. It's a calculator. What do you do?",
   "o": [
    "Allow it so that it works",
    "Remove the app",
    "Allow messages only"
   ]
  },
  "2027-06-14": {
   "id": "w:2027-06-14",
   "q": "A caller knows a patient's name and birthday, but fails the last check. What do you do?",
   "o": [
    "Give the first letter as a hint",
    "Accept it, since two out of three is good",
    "Offer to call the number on file"
   ]
  },
  "2027-06-21": {
   "id": "w:2027-06-21",
   "q": "Your friend sends a cracked version of paid software. What do you do?",
   "o": [
    "Don't install it",
    "Install it on your work PC only",
    "Install it with Wi-Fi turned off"
   ]
  },
  "2027-06-28": {
   "id": "w:2027-06-28",
   "q": "You sent a client's file to the wrong Slack channel. What do you do?",
   "o": [
    "Report it right away, then follow instructions",
    "Delete it and say nothing",
    "Hope that no one opened it"
   ]
  },
  "2027-07-05": {
   "id": "w:2027-07-05",
   "q": "Which of these is safe to post on your Facebook?",
   "o": [
    "A funny story about a patient, no name",
    "A photo of your dashboard at work",
    "That you had a good shift"
   ]
  },
  "2027-07-12": {
   "id": "w:2027-07-12",
   "q": "A website says your password was found in a leak. What do you do?",
   "o": [
    "Change it on that one site only",
    "Change it everywhere you used it",
    "Add a number to the end of it"
   ]
  },
  "2027-07-19": {
   "id": "w:2027-07-19",
   "q": "Your client asks you to use her own login instead of getting one. What do you do?",
   "o": [
    "Use it, but only on weekdays",
    "Ask Sir Rendy to request your own access",
    "Use it, since she allowed it"
   ]
  },
  "2027-07-26": {
   "id": "w:2027-07-26",
   "q": "You're done with your shift on a shared PC. What do you do?",
   "o": [
    "Sign out of every client system and the PC",
    "Close all the tabs",
    "Turn off the screen"
   ]
  },
  "2027-08-02": {
   "id": "w:2027-08-02",
   "q": "An email from \"HR\" has a link to see everyone's new rates. What do you do?",
   "o": [
    "Don't click, and report it",
    "Forward it to your team",
    "Click, but don't log in"
   ]
  },
  "2027-08-09": {
   "id": "w:2027-08-09",
   "q": "You want AI to improve a message to a patient. What do you do?",
   "o": [
    "Remove all names and details first",
    "Paste it as it is, then delete the chat",
    "Paste it, but change the first name"
   ]
  },
  "2027-08-16": {
   "id": "w:2027-08-16",
   "q": "The delivery rider asks for the code that was sent to your phone. You ordered nothing. What do you do?",
   "o": [
    "Don't give it",
    "Give it so he can leave",
    "Ask him to read the first digits"
   ]
  },
  "2027-08-23": {
   "id": "w:2027-08-23",
   "q": "Your home router still uses the password on its sticker. What do you do?",
   "o": [
    "Cover the sticker with tape",
    "Change it to a long one of your own",
    "Leave it, since it looks random"
   ]
  },
  "2027-08-30": {
   "id": "w:2027-08-30",
   "q": "A QR code on a poster offers free load. What do you do?",
   "o": [
    "Don't scan it",
    "Scan it using mobile data",
    "Scan it, but don't pay anything"
   ]
  },
  "2027-09-06": {
   "id": "w:2027-09-06",
   "q": "You hear a teammate say a patient's full name and illness out loud. What do you do?",
   "o": [
    "Tell the story to someone else",
    "Quietly remind them to lower their voice",
    "Join in, since you know the case"
   ]
  },
  "2027-09-13": {
   "id": "w:2027-09-13",
   "q": "You lost your work laptop on the way home. When do you report it?",
   "o": [
    "Now, even at 6 AM",
    "At the start of your next shift",
    "After you retrace your steps for a day"
   ]
  },
  "2027-09-20": {
   "id": "w:2027-09-20",
   "q": "A \"client\" on a new number asks you to change the payroll account. What do you do?",
   "o": [
    "Change it, then tell the client",
    "Ask for a screenshot as proof",
    "Call the client on the number you have"
   ]
  },
  "2027-09-27": {
   "id": "w:2027-09-27",
   "q": "Your teammate forgot her password and asks for yours. What do you say?",
   "o": [
    "\"Here, but change it after\"",
    "\"Let's get yours reset\"",
    "\"I'll type it in for you\""
   ]
  },
  "2027-10-04": {
   "id": "w:2027-10-04",
   "q": "A browser extension offers cheaper shopping and wants to \"read all site data\". What do you do?",
   "o": [
    "Don't install it on your work browser",
    "Install it, because it has good reviews",
    "Install it and switch it off at work"
   ]
  },
  "2027-10-11": {
   "id": "w:2027-10-11",
   "q": "Which message should make you slow down the most?",
   "o": [
    "\"Meeting moved to 11 PM\"",
    "\"Do this now and don't tell anyone\"",
    "\"Please update the sheet when you can\""
   ]
  },
  "2027-10-18": {
   "id": "w:2027-10-18",
   "q": "You printed a patient list by mistake. What do you do?",
   "o": [
    "Use the back as scratch paper",
    "Shred it, and report it if anyone saw it",
    "Fold it and put it in the trash"
   ]
  },
  "2027-10-25": {
   "id": "w:2027-10-25",
   "q": "An old client's system still lets you log in. What do you do?",
   "o": [
    "Check that nothing is broken",
    "Report it so that it gets closed",
    "Save the link for later"
   ]
  },
  "2027-11-01": {
   "id": "w:2027-11-01",
   "q": "A text says, \"Your GCash will be locked. Verify here.\" What do you do?",
   "o": [
    "Open the GCash app yourself",
    "Reply STOP to the message",
    "Tap the link before it locks"
   ]
  },
  "2027-11-08": {
   "id": "w:2027-11-08",
   "q": "You need to share your screen on a call. What comes first?",
   "o": [
    "Share the entire screen to save time",
    "Ask everyone to look away from names",
    "Close other tabs and share one window"
   ]
  },
  "2027-11-15": {
   "id": "w:2027-11-15",
   "q": "A courier text asks for a ₱50 fee to release your parcel. What do you do?",
   "o": [
    "Pay it, because it's a small amount",
    "Check in the courier's own app",
    "Send the rider's number to a friend"
   ]
  },
  "2027-11-22": {
   "id": "w:2027-11-22",
   "q": "A message offers an early bonus if you confirm your bank details. What do you do?",
   "o": [
    "Report it. Details are updated only in the portal",
    "Send only the account name",
    "Fill in the form before it closes"
   ]
  },
  "2027-11-29": {
   "id": "w:2027-11-29",
   "q": "A Black Friday site has prices that look too good. What do you check first?",
   "o": [
    "How long the sale will last",
    "The web address and real reviews",
    "How many items are left in stock"
   ]
  },
  "2027-12-06": {
   "id": "w:2027-12-06",
   "q": "You're clearing your Downloads before the break and see client files. What do you do?",
   "o": [
    "Move them to your personal Drive",
    "Delete them and empty the Recycle Bin",
    "Leave them for next year"
   ]
  },
  "2027-12-13": {
   "id": "w:2027-12-13",
   "q": "It's your last shift before the holidays. What do you do with your work laptop?",
   "o": [
    "Lend it to family for the break",
    "Leave it on in case someone needs it",
    "Update it, shut it down and lock it away"
   ]
  }
 }
};
