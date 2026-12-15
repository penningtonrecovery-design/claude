# Competitor and partner research

Pulled on 2026-12-15 through treg. US data. Traffic and ad-spend figures are third-party
estimates (DataForSEO, SpyFu), good for comparing sites with each other, not exact counts.
See also [KEYWORD_RESEARCH.md](KEYWORD_RESEARCH.md).

## Competitors

| | US Google traffic/mo | Google ad spend | Facebook/Instagram ads |
| --- | ---: | --- | --- |
| Character.AI | ~172,000 | none seen | not checked |
| Nomi | ~26,000 | none seen | not checked |
| Replika | ~15,000 | ~$7,000/mo | 23 running |
| Kindroid | ~14,000 | none seen | not checked |
| Pi (pi.ai) | ~2,600 | ~$64,000/mo | lookup failed |
| Kings Community | no website | none | none running |
| Movember | ~6,300 | none | not checked |
| HeadsUpGuys | ~3,700 | none | not checked |

### What each one is doing

- **Pi buys its traffic.** It spends heavily on Google ads but has little unpaid search traffic.
  The Facebook ad lookup matched an unrelated fitness app, so we have no data on its social ads.
- **Replika sells customization, not help.** All 23 current ads (started 25 Nov to 13 Dec 2026)
  carry the same message: "Pick their look, voice and name. Your AI friend, your casting call."
  The headlines are "The AI friends are talking", "Can't sleep?" and "Meet Replika, your cozy AI
  companion." They run on Facebook, Instagram, WhatsApp and Threads.
- **Kings Community (JR Harvey) is the closest match to our audience.** It is social-only: TikTok,
  Instagram (@kings__community) and Facebook, with no website and no paid ads. Every post funnels
  to "DM me 'Awaken'" to apply for mentorship. Its men's-mental-health TikToks reach 100K to 1.3M
  views.
- **Character.AI, Nomi and Kindroid** are roleplay and relationship apps. On TikTok their content
  is "rating Character.AI alternatives" and AI-girlfriend videos.

### Where Fatherly Friend can stand apart

- Nobody is advertising on the father-wound or fatherless angle. This matches the cheap ad costs in
  the keyword research.
- No competitor offers a warm, steady older voice. Replika is about building a character, Pi is a
  general assistant, and Kings Community is a younger mentorship pitch.
- Keep clear of the "AI companion" crowd's romance and roleplay framing.

## Voiceover sample

The first in a "Things your dad never taught you" series, for TikTok and Reels. It takes about
45 seconds to read.

> Things your dad never taught you. Number one: how to apologize. Not the quick "sorry" you mumble
> to make it go away. A real one. Say what you did, plain and simple. "I was short with you, and
> that wasn't fair." Don't add "but." The minute you say "but," you've taken it back. Then ask what
> would make it right, and actually listen. It feels small, son. It isn't. It's one of the
> strongest things a man can do. I'm Fatherly Friend, an AI, here whenever you want someone to
> talk it through with.

It was generated with MiniMax Speech 2.8 HD (about $0.05 per take) in two voices:
`English_Gentle-voiced_man` (warm, American; the recommended one) and
`English_Deep-VoicedGentleman` (wiser, British). Both used speed 0.9, pitch -1 and the "calm"
emotion. The gentle-voiced take is saved at
[marketing/voiceover-01-how-to-apologize.mp3](marketing/voiceover-01-how-to-apologize.mp3). To make it again:

```bash
treg call minimax.voice-gen.speech-2-8-hd --method POST --data '{"model":"speech-2.8-hd",
  "text":"…","stream":false,"output_format":"url","language_boost":"English",
  "voice_setting":{"voice_id":"English_Gentle-voiced_man","speed":0.9,"vol":1,"pitch":-1,"emotion":"calm"},
  "audio_setting":{"sample_rate":44100,"bitrate":128000,"format":"mp3","channel":1}}'
```

### Number two: how to ask for help

Saved at [marketing/voiceover-02-how-to-ask-for-help.mp3](marketing/voiceover-02-how-to-ask-for-help.mp3).
It uses the same voice and settings.

> Things your dad never taught you. Number two: how to ask for help. Somewhere along the way you
> learned that a man handles it alone. He doesn't. Not the strong ones, anyway. Keep it short and
> honest. "I'm having a rough stretch. Can we talk this week?" That's it. You don't owe anyone the
> whole story up front. Pick one person. Say it out loud. Let them show up for you. Asking isn't
> weakness, son. It's how strong men stay standing. I'm Fatherly Friend, an AI, here whenever you
> want someone to talk it through with.

### Number three: how to say no

Saved at [marketing/voiceover-03-how-to-say-no.mp3](marketing/voiceover-03-how-to-say-no.mp3).
It uses the same voice and settings.

> Things your dad never taught you. Number three: how to say no. If you grew up keeping the peace,
> "yes" probably comes out before you've even thought about it. Then you're stretched thin and
> quietly angry. Try this. "Thanks for thinking of me, but I can't take that on." No long excuse.
> The more you explain, the more it sounds like a door left open. If you need time, say "Let me
> get back to you," and mean it. A good no protects your yes, son. People trust a man whose word
> holds. I'm Fatherly Friend, an AI, here whenever you want someone to talk it through with.

### Number four: how to handle money

Saved at [marketing/voiceover-04-how-to-handle-money.mp3](marketing/voiceover-04-how-to-handle-money.mp3).
It uses the same voice and settings.

> Things your dad never taught you. Number four: how to handle money. Nobody sat you down, so you
> figured it out the hard way. That's alright. Start simple. For one month, write down where every
> dollar goes. No judging, just looking. Then, before you spend a cent of your paycheck, set a
> little aside. Even twenty dollars. Build a small cushion, so a flat tire doesn't become a crisis.
> And if you're in debt, don't hide from it. Open the letters. Make a plan. Money's not about being
> rich, son. It's about sleeping at night. I'm Fatherly Friend, an AI, here whenever you want
> someone to talk it through with.

### Number five: how to be a dad

Saved at [marketing/voiceover-05-how-to-be-a-dad.mp3](marketing/voiceover-05-how-to-be-a-dad.mp3).
It uses the same voice and settings.

> Things your dad never taught you. Number five: how to be a dad. Maybe you never had one to copy.
> So you're scared you'll get it wrong. Here's the thing, son. Caring that much is already a good
> start. Show up. Not just for the big moments. The car rides. The boring Tuesday nights. When you
> mess up, and you will, say so. "I got that wrong. I'm sorry." Your kids learn more from watching
> you fix it than from you being perfect. You don't need a map. You just need to keep showing up.
> I'm Fatherly Friend, an AI, here whenever you want someone to talk it through with.

### Number six: how to handle anger

Saved at [marketing/voiceover-06-how-to-handle-anger.mp3](marketing/voiceover-06-how-to-handle-anger.mp3).
It uses the same voice and settings.

> Things your dad never taught you. Number six: how to handle anger. Anger isn't the enemy, son.
> It's a signal that something matters to you. The trouble starts when it drives and you ride
> along. When you feel it rising, step away. Walk around the block. Breathe slow, longer out than
> in. Say "I need ten minutes," and come back when you can talk, not shout. Then ask what's
> underneath. Usually it's hurt, or fear, or feeling disrespected. And if your anger ever scares
> you, or the people you love, get real help. That's strength, too. I'm Fatherly Friend, an AI,
> here whenever you want someone to talk it through with.

### Number seven: how to make friends

Saved at [marketing/voiceover-07-how-to-make-friends.mp3](marketing/voiceover-07-how-to-make-friends.mp3).
It uses the same voice and settings.

> Things your dad never taught you. Number seven: how to make real friends. Somewhere after
> school, most men stop making new ones. Then one day you look up and you're on your own.
> Friendship needs a reason to keep showing up. A weekly game. A gym. A Saturday project. When you
> meet a good one, be the one who texts first. "Want to grab a bite Thursday?" It feels awkward.
> Do it anyway. Then go a little deeper than sports and weather. Ask how he's really doing. Most
> men are waiting for someone else to go first, son. Be that man. I'm Fatherly Friend, an AI, here
> whenever you want someone to talk it through with.

### Number eight: how to get through a breakup

Saved at [marketing/voiceover-08-how-to-get-through-a-breakup.mp3](marketing/voiceover-08-how-to-get-through-a-breakup.mp3).
It uses the same voice and settings.

> Things your dad never taught you. Number eight: how to get through a breakup. It hurts. Let it.
> You don't have to be fine by Monday. Keep your days simple. Get up. Eat a real meal. Get
> outside, even for a walk. Put the phone down at night. Don't check her pages, and don't send
> that late text. Lean on your people. Tell one friend the truth about how you're doing. When
> you're ready, ask what you learned, not who was to blame. This chapter ending isn't the end of
> your story, son. I'm Fatherly Friend, an AI, here whenever you want someone to talk it through
> with.

### Number nine: how to talk to your father

Saved at [marketing/voiceover-09-how-to-talk-to-your-father.mp3](marketing/voiceover-09-how-to-talk-to-your-father.mp3).
It uses the same voice and settings.

> Things your dad never taught you. Number nine: how to talk to your own father. Maybe he's still
> around, and there's a lot left unsaid. You don't have to fix everything in one talk. Start
> small. A call. A coffee. Say what's true for you, without a list of charges. "I wish we'd been
> closer. I'd like to try." He may not give you what you need. Some fathers can't. That's about
> his limits, not your worth. And if talking to him isn't safe or healthy, you're allowed to keep
> your distance, son. Peace counts too. I'm Fatherly Friend, an AI, here whenever you want someone
> to talk it through with.

### Number ten: how to handle a job interview

Saved at [marketing/voiceover-10-how-to-handle-a-job-interview.mp3](marketing/voiceover-10-how-to-handle-a-job-interview.mp3).
It uses the same voice and settings.

> Things your dad never taught you. Number ten: how to handle a job interview. Show up ten minutes
> early, dressed a notch above the job. Firm handshake, look them in the eye, use their name.
> Before you go, learn three things about the company, and have one story ready about a problem
> you solved. When you don't know something, say so, then say how you'd find out. Honesty beats
> bluffing. At the end, ask a real question. "What does a great first year look like here?" Then
> send a short thank-you note that same day. They're not just hiring skills, son. They're hiring a
> man they can count on. I'm Fatherly Friend, an AI, here whenever you want someone to talk it
> through with.

### Number eleven: how to look after your health

Saved at [marketing/voiceover-11-how-to-look-after-your-health.mp3](marketing/voiceover-11-how-to-look-after-your-health.mp3).
It uses the same voice and settings.

> Things your dad never taught you. Number eleven: how to look after your health. A lot of men
> only see a doctor when something breaks. Don't wait for that. Get a checkup once a year. Know
> your blood pressure. Tell the truth about how you're sleeping and drinking. Move your body most
> days. A brisk walk counts. Drink water. Eat something green. Go to bed at a decent hour. And
> your mind is part of your health. If you've felt low for weeks, say so. Taking care of yourself
> isn't selfish, son. The people who love you need you around. I'm Fatherly Friend, an AI, here
> whenever you want someone to talk it through with.

### Number twelve: how to handle grief

Saved at [marketing/voiceover-12-how-to-handle-grief.mp3](marketing/voiceover-12-how-to-handle-grief.mp3).
It uses the same voice and settings.

> Things your dad never taught you. Number twelve: how to handle grief. When you lose someone,
> there's no right way to feel. Sad, numb, angry. It's all grief. Men are often told to be strong
> and get back to work. You can do both. Work, and still grieve. Say their name. Tell the stories.
> Let yourself cry when it comes. Some days will be fine, and then a song will flatten you. That's
> normal. If the weight doesn't lift, or you start to feel hopeless, reach out to someone. You
> don't have to carry it alone. Grief is love with nowhere to go, son. Give it somewhere. I'm
> Fatherly Friend, an AI, here whenever you want someone to talk it through with.

## Possible partners

People's names are left out of this public repo on purpose. Look them up on LinkedIn by
organization and role, or rerun the search below.

| Organization | Roles to approach | Why |
| --- | --- | --- |
| Movember | Director of Partnerships (US, New York); Global Director of Partnerships | Largest men's health charity; has a partnerships team |
| HeadsUpGuys | Community Engagement & Partnerships | Men's depression resource; fits our referral and safety needs |
| National Fatherhood Initiative (fatherhood.org) | Program Success Director; Director of Military Programming | Fatherhood focus; the military program fits men without father figures |
| Men's Health Network | Chief Executive; Partnerships Advisor | US men's health advocacy group |

Check every contact against their current LinkedIn profile before reaching out. Directory data
goes out of date.

```bash
treg call treg.people.search --method POST --header 'X-Treg-Route-Max-Cost: 0.02' \
  --data '{"company_domain":"movember.com","title":["partnerships","director"],"limit":6}'
```

Cost of this research: about $0.15.
