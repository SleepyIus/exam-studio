# Verification

## Automated checks

Run the existing synthetic regression suite:

```sh
node --test tests/*.test.mjs
```

The current suite contains 452 passing tests covering import structure, key association, validation, question interactions, scoring, navigation, shuffling, custom snapshots, organization, and backup compatibility. Fixture PDFs and their generators are included; personal exam files are not.

## Browser checks

For changes that affect practice or saved data, exercise the affected controls in both Native and ATI-inspired themes. Check import → setup → answer → save → reload → resume → submit. Confirm answers remain hidden before submission and grading labels distinguish unverified and ungraded questions.

For source or bank changes, verify case dependencies, source-PDF associations, independent custom copies, archive/restore behavior, and backup restoration. Use synthetic material in automated tests.

For visual changes, check desktop and narrow layouts, keyboard focus, accessible names, asset loading, and both themes. The selected practice-page mark is shared by the app header and browser icon.

## Limits

Passing tests and successful imports do not establish clinical accuracy, universal PDF compatibility, or lossless recovery of all images and case relationships. Physical iPad/touch testing remains outstanding. No new real-file evaluation is implied by a visual-only update.

Detailed historical evaluation records are kept locally outside the published source. Earlier versions of public documentation remain in Git history.
