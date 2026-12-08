---
title: Every Line Was Written by an Agent. Every Decision Was Mine.
date: 2026-12-08
tags: [AI, Open Source, Workflow]
image: thumbnail.jpg
imageCaption: The arm does the assembly. The blueprint stays in my hand.
description: This year I gave myself a challenge to build software where an agent writes all of the code. Three projects later, here's what worked, what didn't, and why the harness matters more than the model.
tldr: In 2026 I let agents write all of the code on three projects. In bull-board, an open-source queue dashboard downloaded about 3 million times a week, I went from 2 pull requests in February to 100 merged by December. Aperi, a consumer app for couples, went from Capacitor to React Native and from near-zero search traffic to over 1,000 clicks a day. TDB Finances, our internal operations platform, changed how we make decisions at the company. The agent wrote every line. What made it work was a harness built separately for each repository, and a clear idea of what I wanted to build.
---

At the start of the year I gave myself a few challenges. Build software where an agent writes all of the code, put it in front of real users, and see how far it goes. Partly curiosity, partly because that's where the industry is heading and I wanted to find out for myself instead of reading about it.

Not all of them worked out, but three did. This post is about those three, what they have in common, and what I'd tell anyone trying the same thing.

The short version: every line was written by an agent, and every decision was made by me. That second part is less clean than it sounds. Plenty of tasks were too big to just hand over, and I spent a lot of time going back and forth with the agent on how to approach them. But as a rule, it held.

## bull-board: from 2 pull requests to 100

In March I wrote about [fixing a bug in a library I'd never read before](/thoughts/ai-open-source-contributions). That was [bull-board](https://github.com/felixmosh/bull-board), a dashboard for BullMQ queues that I use at work every day. Two pull requests, a global concurrency setting and a retry fix.

Nine months later I've opened 105 pull requests there, and 100 of them are merged. The library itself went from about 640 thousand downloads a week in December 2025 to about 3 million a week now. I didn't cause that growth, BullMQ is just getting more popular and bull-board comes along with it. But it does mean that a lot of people now run a dashboard that has a new UI, job search, historical metrics, a schedulers view, BullMQ v6 support, a standalone CLI with an official Docker image, and Redis Cluster and Sentinel support, all of which I built with an agent.

![bull-board 9 with the new UI: grouped queues in the sidebar, a throughput chart from the historical metrics, and job details for a single job](/images/thoughts/every-line-by-an-agent/bull-board-dashboard.jpg)

The interesting part is when it happened. Between February and April I merged four pull requests. Then in June I opened one that added contract tests for every server adapter (Express, Fastify, Hono, Koa, Hapi, H3, Elysia, NestJS, Bun), raised test coverage from 62% to 90%, and added a CLAUDE.md. Counting that one, 96 pull requests got merged from June on.

| Month (2026) | Merged pull requests |
|---|---|
| February | 2 |
| March | 1 |
| April | 1 |
| May | 0 |
| June | 5 |
| July | 23 |
| August | 31 |
| September | 21 |
| October | 4 |
| November | 12 |

I don't think the model was the difference. The difference was that the agent could finally check its own work. Before the contract tests, a change in the core could quietly break the Koa adapter and nobody would notice until a user did. After them, the agent finds out in a few minutes. The repo now also tests against the lowest supported BullMQ version and both majors on every run, because "it works on the version I have installed" is exactly the kind of mistake an agent makes confidently.

This is also my first real open-source project. It took me a while to get comfortable with it, mostly because I'm working in someone else's house. The maintainer decides what goes in, so the harness has to fit his rules, not mine. The parts that help every contributor (the tests, the CLAUDE.md) went upstream. The parts that are just how I work stay on my machine.

## Aperi: one wrong turn, then fast

[Aperi](https://getaperi.com) is an app for couples: one question a day, and it learns what you like and gradually goes deeper. NestJS and PostgreSQL on the backend, a Next.js website, and a mobile app. It started in February and has 1,316 commits and 97 merged pull requests so far.

The bad decision was Capacitor. In March I wrapped the web app in a native shell because it was the fastest way to get onto the App Store. It worked, but it never felt like a native app, and the list of workarounds kept growing. In August we rewrote the mobile app in React Native with Expo. That went quicker than I expected, and if I did it again I'd skip Capacitor entirely.

The most tedious part wasn't code at all. It was permissions. Aperi talks to Apple, Google Play, RevenueCat, Stripe, Firebase, and a handful of other services, and each one needs keys. I wanted the agent to be able to release builds and run deployments, but I didn't want someone who gets access to my laptop to be able to pick up those keys and do whatever they like with them. Working out where each key lives, what can read it and what the agent is allowed to do with it took longer than some features.

The project's CLAUDE.md has rules that come straight from mistakes. Every service gets OpenTelemetry tracing. Every user-facing feature ships with its analytics events, because a feature with no events is a feature nobody can tell is working. Backend tests always run scoped, never the full suite.

And then there's SEO. The website has guides and question lists that answer what people actually search for, like "flirty questions to ask your partner". In September search traffic was basically zero. In the last three months it got 15.6 thousand clicks and almost 500 thousand impressions, and right now it's over a thousand clicks a day and still going up.

![Google Search Console for getaperi.com, September to December 2026: 15.6K clicks and 498K impressions over three months, rising from near zero to over 1,000 clicks a day](/images/thoughts/every-line-by-an-agent/aperi-search-console.jpg)

## TDB Finances: we can finally see the company

I wrote about [our internal operations platform](/thoughts/brain-i-cant-explain) in June, mostly about how uncomfortable it is to depend on a system nobody fully holds in their head. Six months later I care less about that and more about what it gave us.

The platform reads invoices, matches them against Zoho Books and Harvest and against what we've issued, splits costs between departments and teams, reads email, sends follow-ups, creates tasks, and tracks exchange rates and compliance documents. Our accountant sends payroll and historical records as Excel files and the system matches them against what it already knows. Some of the labeling uses AI, but a lot of the matching is plain old algorithms, and they do the job fine.

When a company turns over one or two million złoty, you can keep it in your head and in a few spreadsheets. We have entities in Poland, Saudi Arabia and Australia, more being opened in Saudi, and new partners. At that point spreadsheets stop working. We needed one place where all the data lands, labeled consistently, so we can look at profitability per client, what each department costs, what's shared, and how all of that moves over time.

Now we have it, and it changed how we decide things. Instead of arguing from a feeling, we open a chart. Some of the decisions we made this year we wouldn't have made without it, because we simply couldn't see the problem before.

## The harness is the work

Each of these projects has a different harness, and I mean really different. bull-board is a library with nine server adapters, so its harness is mostly a test matrix. Aperi is a product with a mobile app, so its harness is release scripts, OTA channels, analytics rules and a lot of permissions. TDB Finances is mostly integrations with external systems, so its harness is generated API types, Docker-only backend tests and reference docs the agent reads when it needs them.

On top of that sits my global setup, which applies everywhere: how I want commits written, that pushes only happen when I say so, that credentials live in the keychain, that the agent doesn't write comments restating the code. Most of those rules exist because I got the wrong behaviour at least once.

None of it transfers for free. Each new repository took time before the agent was actually useful there, and that time went into tests, instructions and guardrails, not features. I think this is the part that gets skipped when people say AI makes them ten times faster, because the speed only shows up after that work is done.

The other thing that doesn't transfer is knowing what to build. I wrote about that in [a separate post](/thoughts/why-you-need-a-spec) and I still think it's the main thing. I've built backends, mobile apps and finance tooling before, so I could tell when the agent was confidently heading the wrong way. Without that, all three projects would look finished and fall apart later.

## Giving some of it back

One thing I like about this setup is that it frees up time and tokens I can spend outside my own projects. bull-board is the first example. I use it every day, and now I can put real work into it instead of opening an issue and waiting. I want to do more of that, including sponsored work on libraries we depend on, so the speed doesn't only go into our own products.
