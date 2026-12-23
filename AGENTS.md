# Working on Arcs

Rules for anyone changing this repository, whether a person or an AI agent.

## Break large pull requests into small ones

One pull request makes one change that Andrew can read, try and undo by itself.

- **Plan the pieces first.** If a feature needs more than one pull request, list them in order and agree on the list with Andrew before writing code.
- **Every piece must be safe to go live.** After each merge the site still works, even if the feature is unfinished.
- **Keep unfinished work hidden.** Leave out the button or link that opens it until the last piece. Use a feature flag only when that is not enough, such as when Andrew needs to try the feature on the live site before anyone else.
- **Every flag has an end.** The list of pieces finishes with a pull request that deletes the flag.
- **Change a database in steps.** Add the new shape first, then move the code to it. Remove the old shape in a later pull request, so the code can still be rolled back.
- **Split when it grows.** If a pull request starts doing a second thing, stop and move that part to its own.

Why: a small change can be read properly and tested on its own. If it breaks something, it is clear which change did it, and undoing it does not undo anything else.

### Example: an API that stores data for subscribers

As one pull request, this would be weeks of work that nobody could review well. Split up, each piece goes live before the next one starts:

1. Create the database tables. Nothing uses them yet.
2. Add sign-in, hidden from users.
3. Add saving and loading arcs through the API, still hidden.
4. Connect the app to the API behind a feature flag, switched on only for Andrew's account.
5. Add payments, using the payment provider's test mode.
6. Turn it on for everyone.
7. Delete the flag.
