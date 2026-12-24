# Case study: Naticake

A web app for a real cookie business in Cali, Colombia, built by a team of six students of the
Software Development Technology program at Universidad del Valle over the 2026-II semester. It
is also the project of the course _Introducción a la Gestión de Proyectos de Software_, so it was
run in sprints with a backlog, estimates and a client demo at the end of each one.

## The problem

The owner sells at the counter, at fairs and through WhatsApp. Before the app:

- Every sale of the day was written by hand into a WhatsApp chat, so totals, best sellers and
  pending payments had to be worked out manually.
- WhatsApp orders arrived as free text ("2 de chips y una de nutella para mañana a las 3"), were
  answered one by one, and nothing connected them to the kitchen or to the payment.
- There was no single place to see what to bake today, what was already paid and who still owed.

## Constraints that shaped the design

- **The phone is the main device.** The owner and her staff work from a phone at the counter and
  a tablet in the kitchen. Every screen is designed mobile first; desktop is the secondary case.
- **Small team, small budget.** Free or low-cost tiers (Render, Vercel, Supabase), one API
  instance, no paid services beyond WhatsApp and the payment gateway fees.
- **Real money, real customers.** Mistakes in totals, double charges or a bot that invents prices
  were not acceptable.

## What was built

| For              | What it does                                                                                                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Counter (Caja)   | One-hand checkout: products, combos, discounts, customer search, pickup or delivery, now / scheduled / past sale, split payments. "Pedidos del día" shows the next action for every order. |
| Kitchen (Cocina) | Live queue over Server-Sent Events, today first and upcoming days apart; start, ready, deliver and tell the customer.                                                                      |
| Customers        | Order from WhatsApp with buttons, lists and the native WhatsApp cart; pay by bank transfer (proof checked by staff from the chat) or by link; hear when the order is ready or on its way.  |
| Staff            | An inbox to take over any WhatsApp conversation from the bot and hand it back.                                                                                                             |
| Owner            | Orders history, customers, catalog with images, combos, events and fairs, opening hours, staff and sales metrics.                                                                          |

## Key decisions

- **A guided bot first, the LLM second.** Ordering runs on WhatsApp buttons and lists generated
  from the real menu and opening hours, so it is instant, free of tokens and cannot offer a time
  the shop is closed. The LLM (Gemini) only answers free text, through the same server-side tools,
  and never computes money. If it fails, the guided flow takes over. The bot is
  tested but not in use: it needs another phone line or a change to the WhatsApp number the shop
  already uses, and the owner decided the benefit did not justify that disruption for now.
- **The server owns the money.** Integer cents, current catalog prices on every order,
  `Serializable` transactions for status changes, edits and payments, and a payment confirmed only
  after re-reading the transaction from the gateway.
- **Test in production without touching real data.** Every query is scoped by `isTest`. A
  developer role and registered test phones create test orders, customers and conversations that
  never appear in real sales or metrics, so the app can be shown and tested in
  production, including the bot on Meta's test number.
- **The operator decides when to notify.** The first version told the customer automatically
  when an order was ready. With the owner we changed it to a button: for a 3 p.m. delivery the
  right moment is when the driver leaves, not when the cookies come out of the oven.
- **One view per role.** Caja and Cocina each see only their screen but can run the whole order
  cycle from it, because in a small shop roles overlap.
- **Rules written down.** Architecture decisions live in ADRs; a UI guide decides page vs panel vs
  dialog, skeletons and copy; ESLint enforces layering and module boundaries.

## How we worked

I was a developer and the **product owner**: I gathered requirements with the owner, turned
them into the backlog, validated every sprint with her and distributed the work across the team.
Decisions like the manual "order ready" notice, the per-role views and the WhatsApp flow came out
of those reviews.

Before publishing the repository we ran an **enterprise-style audit**
([audit](audit/README.md)): secrets and history check, licensing, GitHub protections, environment
variables, then every backend module and frontend feature against a checklist. It found and fixed
real bugs (validation errors with code and message swapped, a quantity limit that disagreed
between paths, a page that could stay unable to scroll) and left rules in place so they do not
come back.

## Results

Version 1.0.0 is live and the owner is trying it step by step, starting with orders and sales
metrics. The goal is to replace the manual sales log in WhatsApp with a record of every order, its
payment and its status. Usage figures will be added once there is enough real data.

## What is next

- Connect the owner's Wompi account for automatic payments (the integration is built and tested
  with a simulated gateway).
- Move background jobs to a queue (pg-boss) before running more than one API instance.
- More reports (retention, preparation times) on the metrics screen.
