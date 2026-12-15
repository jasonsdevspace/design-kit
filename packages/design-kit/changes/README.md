# Changes for the next release

A pull request that changes what the package gives a page, its tokens, sheets, controls, React
components, theme script, Vite entry, reference, README or package metadata, writes its changelog
text here, in a file of its own named for the issue it closes or is part of, such as `284.md`, and
leaves `CHANGELOG.md` alone. A pull request that changes only tests, CI, the site or the
repository's own docs writes none, since the changelog is read by the people who use the package.
Two pull requests open at once write different files, so merging one leaves the other free of
conflicts. A later pull request for the same issue adds to its file.

A file opens with a sentence for the entry's opening paragraph, then holds a bullet for each part of
the change, each opened by the lead-in the changelog's entries use, in their order: **Upgrading.**
when a page has to change anything, then **Tokens.**, **Sheets.**, **Controls.**, **React.**,
**Theme script.**, **Vite.**, **Package.** and **Docs.**, each only where the change has something
to say:

```markdown
A row can hold a picture at its start, with tiles flowing into columns.

- **Sheets.** `dk-row-picture` as a row's first child sits at its start in a column of its own.
```

The opening holds plain words and code spans alone, with no emphasis, link or list, since the
site's Releases page shows the first sentence of each version's opening as text, and its build fails
on any other markdown there. A sentence ends at a full stop outside a code span that a space or the
opening's end follows, so a version number such as 0.9.13 inside one does not end it.

The pull request that bumps the version folds every file here into the version's entry, its opening
into the entry's opening paragraph and each bullet into the bullet with the same lead-in, and
deletes the files. The release workflow stops while anything but this file is left, a link included,
or while the changelog keeps its `## Unreleased` heading.
