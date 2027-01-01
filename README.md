# OutClimb

This is a general web service for everything OutClimb. (Not including our marketing website.) Originally we had separate services for individual domains, however to save money we wanted to combine them.

## License Notice

Copyright 2027 OutClimb

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.

## Structure

The backend of this project uses N-Layer architecture that uses three consecutive layers:

- HTTP Layer for handling requests and responses
- App Layer for handling business logic
- Store Layer for handling database transactions

This allows for a separation of concerns throughout the web application making sure only the necessary data is passed through to each layer.

The frontends can be found in the `packages` folder:

- `donate` - This is the frontend for the donation form.
- `events` - This is the frontend for the events listing.
- `form` - This is the frontend for the registration forms.
- `manager` - This is the frontend for the management portal.
- `pages` - This is the frontend for our main site.
- `site` - Shared library of public site components (header, footer, links, theme) used by the public frontends.

## Running locally

Make sure you have Docker installed. Copy the `configs/local.env.sample` to `configs/local.env` and adjust any values as needed.

Add the following entries to your hosts file (`/etc/hosts` on macOS/Linux, `C:\Windows\System32\drivers\etc\hosts` on Windows) so the local domains resolve correctly:

```
127.0.0.1 outclimb.local
127.0.0.1 outcl.local
127.0.0.1 assets.outclimb.local
127.0.0.1 blog.outclimb.local
127.0.0.1 donate.outclimb.local
127.0.0.1 events.outclimb.local
127.0.0.1 outclimb.storage.outclimb.local
127.0.0.1 register.outclimb.local
127.0.0.1 storage.outclimb.local
```

Then from the root of the project directory run:

```
docker compose up -d
```

This will start the backend, frontend, PostgreSQL database, and a local S3-compatible object store ([RustFS](https://rustfs.com)) with the assets bucket created and publicly readable. The RustFS console is available at `http://localhost:9001` (log in with `rustfsadmin` / `rustfsadmin`; if you change `OC_STORAGE_ACCESS_KEY` or `OC_STORAGE_SECRET_KEY` in `configs/local.env`, update `RUSTFS_ACCESS_KEY` and `RUSTFS_SECRET_KEY` for the `storage` service in `docker-compose.yml` to match). The backend and frontend will automatically rebuild on changes. Once running, the main site is available at `http://outclimb.local`, the url shortner at `http://outcl.local`, registration at `http://register.outclimb.local`, donations at `http://donate.outclimb.local`, and assets at `http://assets.outclimb.local`. The management portal can be accessed via `/manage` on any domain.

To follow logs:

```
docker compose logs -f
```

To stop everything:

```
docker compose down
```

However you will need an account, which can be created with the following command:

```
docker compose exec be-builder go run ./main.go create-user -u test-user -p password -n Test -r Admin -e foo@example.com
```

## Contributing

### Commit messages

Commits must follow the [Conventional Commits](https://www.conventionalcommits.org) standard. A local Husky `commit-msg` hook and a CI check on pull requests both enforce this.

### Releases

The whole repository shares one version, which is set by the commit messages on `main`. When CI passes on a push to `main`, [semantic-release](https://semantic-release.gitbook.io) tags the version and publishes a GitHub Release with generated notes. The Docker image is tagged with that version as well as `latest`.

- `feat` produces a minor release.
- `fix` and `perf` produce a patch release.
- `!` after the type, or a `BREAKING CHANGE` footer, produces a major release.
- Other types, such as `chore`, `docs` and `ci`, do not produce a release.

Release notes are on the GitHub Releases page.
