# Security

Please report problems privately through **Security > Report a vulnerability** on GitHub, not in a public issue.

gitkolam handles one secret, the GitHub token. It is sent only to `https://api.github.com/graphql`, redirects are refused, and it never appears in output or errors. The profile workflow needs `contents: write` to push pictures to an `output` branch and nothing more.

In scope: leaking the token, getting script or markup into a generated SVG, writing outside the workspace, or making `--repo` run a program from an untrusted repository.
