# Changelog

## [16.2.2](https://github.com/netlify/build/compare/edge-bundler-v16.2.1...edge-bundler-v16.2.2) (2026-12-21)


### Bug Fixes

* **deps:** use modern-tar in edge-bundler ([#7226](https://github.com/netlify/build/issues/7226)) ([5094210](https://github.com/netlify/build/commit/5094210b6ccf45496d42f8d606b3ee092846e83c))

## [16.2.1](https://github.com/netlify/build/compare/edge-bundler-v16.2.0...edge-bundler-v16.2.1) (2026-12-21)


### Bug Fixes

* drop `deno.lock` ([1edd08f](https://github.com/netlify/build/commit/1edd08fa86c6e47fdb230db93d6021ecfe1ab380))

## [16.2.0](https://github.com/netlify/build/compare/edge-bundler-v16.1.3...edge-bundler-v16.2.0) (2026-10-28)


### Features

* **edge-bundler:** accept a Fetchable default export ([#7259](https://github.com/netlify/build/issues/7259)) ([9959df7](https://github.com/netlify/build/commit/9959df7de6c529b0077ffc580f087a5a15e32779))

## [16.1.3](https://github.com/netlify/build/compare/edge-bundler-v16.1.2...edge-bundler-v16.1.3) (2026-10-08)


### Bug Fixes

* **edge-bundler:** update vendored acorn-typescript ([#7261](https://github.com/netlify/build/issues/7261)) ([d3dd886](https://github.com/netlify/build/commit/d3dd88623cfac1e8b72f95d0addfdbdb0b9103d9))
* run deno without config discovery ([#7263](https://github.com/netlify/build/issues/7263)) ([39ab24b](https://github.com/netlify/build/commit/39ab24be6e42a16d419d4a59e0dd4c4a315aa9aa))

## [16.1.2](https://github.com/netlify/build/compare/edge-bundler-v16.1.1...edge-bundler-v16.1.2) (2026-10-02)


### Bug Fixes

* **deps:** remove tmp-promise from edge bundler ([#7223](https://github.com/netlify/build/issues/7223)) ([b1fed70](https://github.com/netlify/build/commit/b1fed702614a37283b5ea8f4244dd3543cfa3d00))

## [16.1.1](https://github.com/netlify/build/compare/edge-bundler-v16.1.0...edge-bundler-v16.1.1) (2026-09-28)


### Bug Fixes

* **edge-bundler:** don't double-prefix Node.js built-ins that only exist with `node:` ([#7241](https://github.com/netlify/build/issues/7241)) ([37abe93](https://github.com/netlify/build/commit/37abe93b2193d68d45066270ebd4745bf3d9f7db))
* **edge-bundler:** parse declaration files in acorn-typescript's dts mode ([#7244](https://github.com/netlify/build/issues/7244)) ([75ab41a](https://github.com/netlify/build/commit/75ab41a4ba35ccaa5222ecb790ab3dcf6af59783))
* **edge-bundler:** vendor acorn-typescript with unreleased parser fixes ([#7245](https://github.com/netlify/build/issues/7245)) ([c9ae6ed](https://github.com/netlify/build/commit/c9ae6ed4a119a518c3d90a1cf5fc48fe8836f8ee))

## [16.1.0](https://github.com/netlify/build/compare/edge-bundler-v16.0.4...edge-bundler-v16.1.0) (2026-09-25)


### Features

* **edge-bundler:** record import map and vendor manifest usage for tarballs ([#7239](https://github.com/netlify/build/issues/7239)) ([f12cc93](https://github.com/netlify/build/commit/f12cc933d3ffa0bacb1bda1d4057b821737d51c4))

## [16.0.4](https://github.com/netlify/build/compare/edge-bundler-v16.0.3...edge-bundler-v16.0.4) (2026-08-21)


### Bug Fixes

* update @sveltejs/acorn-typescript to 1.0.13 ([#7191](https://github.com/netlify/build/issues/7191)) ([989b62e](https://github.com/netlify/build/commit/989b62eda75e37f0ed7b7015e8fc6941c49cb917))

## [16.0.3](https://github.com/netlify/build/compare/edge-bundler-v16.0.2...edge-bundler-v16.0.3) (2026-08-13)


### Bug Fixes

* **edge-bundler:** accept a bootstrap that exports `serve` ([#7176](https://github.com/netlify/build/issues/7176)) ([ede2f2e](https://github.com/netlify/build/commit/ede2f2e979757050c8f2738e541d4e3645d9da09))

## [16.0.2](https://github.com/netlify/build/compare/edge-bundler-v16.0.1...edge-bundler-v16.0.2) (2026-08-12)


### Bug Fixes

* **deps:** replace dependencies with native functionality ([#7174](https://github.com/netlify/build/issues/7174)) ([e510bb1](https://github.com/netlify/build/commit/e510bb1a4e4141c19c8b8986973285dae2ef5472))

## [16.0.1](https://github.com/netlify/build/compare/edge-bundler-v16.0.0...edge-bundler-v16.0.1) (2026-08-03)


### Bug Fixes

* **deps:** update archiver to v8 ([#7150](https://github.com/netlify/build/issues/7150)) ([457a399](https://github.com/netlify/build/commit/457a3999cf4a6b0030a93f92970358f36a70631a))

## [16.0.0](https://github.com/netlify/build/compare/edge-bundler-v15.1.2...edge-bundler-v16.0.0) (2026-07-24)


### ⚠ BREAKING CHANGES

* **edge-bundler:** the `manifest` property returned by `bundle` is now `Manifest | undefined`. It is `undefined` when no function is bundled.

### Features

* **edge-bundler:** exclude unrouted functions from the bundle ([8140b96](https://github.com/netlify/build/commit/8140b969b3a9c2ae1fbaea76a1e1316ae8a34836))


### Bug Fixes

* **edge-bundler:** retry config extraction on transient network errors ([#7138](https://github.com/netlify/build/issues/7138)) ([efd3a2b](https://github.com/netlify/build/commit/efd3a2b1aab212ee5e06f3f87b585f07b04813d8))

## [15.1.2](https://github.com/netlify/build/compare/edge-bundler-v15.1.1...edge-bundler-v15.1.2) (2026-07-23)


### Bug Fixes

* **edge-bundler:** retry `deno info` on transient network errors ([#7133](https://github.com/netlify/build/issues/7133)) ([37d2c10](https://github.com/netlify/build/commit/37d2c104b7a467bd920ceac0a8ff965a05f93233))

## [15.1.1](https://github.com/netlify/build/compare/edge-bundler-v15.1.0...edge-bundler-v15.1.1) (2026-07-20)


### Bug Fixes

* honor name and generator across all declarations for an edge function, not just the first match ([#7125](https://github.com/netlify/build/issues/7125)) ([bca93db](https://github.com/netlify/build/commit/bca93db2fe28f1ad4a29646fed6ac4f5107ddfbc))

## [15.1.0](https://github.com/netlify/build/compare/edge-bundler-v15.0.4...edge-bundler-v15.1.0) (2026-07-17)


### Features

* trigger no-op releases with NPM Trusted Publishing ([#7131](https://github.com/netlify/build/issues/7131)) ([ec0cd90](https://github.com/netlify/build/commit/ec0cd90d524706f9442346da1d94885abae8a0c9))

## [15.0.4](https://github.com/netlify/build/compare/edge-bundler-v15.0.3...edge-bundler-v15.0.4) (2026-07-13)


### Bug Fixes

* skip directory imports when generating edge function tarballs ([#7126](https://github.com/netlify/build/issues/7126)) ([74ed378](https://github.com/netlify/build/commit/74ed3784574e7863804962ae652a99e3b21bb620))

## [15.0.3](https://github.com/netlify/build/compare/edge-bundler-v15.0.2...edge-bundler-v15.0.3) (2026-07-07)


### Bug Fixes

* update @sveltejs/acorn-typescript to 1.0.11 ([#7121](https://github.com/netlify/build/issues/7121)) ([07f8021](https://github.com/netlify/build/commit/07f8021d1f441275cb170577b9ff698e5b77486b))

## [15.0.2](https://github.com/netlify/build/compare/edge-bundler-v15.0.1...edge-bundler-v15.0.2) (2026-07-02)


### Bug Fixes

* make edge-bundler tars deterministic ([#7118](https://github.com/netlify/build/issues/7118)) ([c8aee02](https://github.com/netlify/build/commit/c8aee024e8390260e1eedcf0bdfe315b52b8ad76))

## [15.0.1](https://github.com/netlify/build/compare/edge-bundler-v15.0.0...edge-bundler-v15.0.1) (2026-06-18)


### Bug Fixes

* **deps:** update dependency esbuild to v0.28.1 ([#7096](https://github.com/netlify/build/issues/7096)) ([95f22fc](https://github.com/netlify/build/commit/95f22fc73481023160dbbe89781a7e5144e1700f))

## [15.0.0](https://github.com/netlify/build/compare/edge-bundler-v14.10.3...edge-bundler-v15.0.0) (2026-06-16)


### ⚠ BREAKING CHANGES

* end of support for Node.js v18 and v20 ([#7054](https://github.com/netlify/build/issues/7054))

### Features

* end of support for Node.js v18 and v20 ([#7054](https://github.com/netlify/build/issues/7054)) ([4358aa0](https://github.com/netlify/build/commit/4358aa0c0c5fedf482c48696305b0c707f3ea408))

## [14.10.3](https://github.com/netlify/build/compare/edge-bundler-v14.10.2...edge-bundler-v14.10.3) (2026-05-27)


### Bug Fixes

* handle TsTypeAssertion that conflicts with JSX handling for tarball bundling ([#7049](https://github.com/netlify/build/issues/7049)) ([3d2a644](https://github.com/netlify/build/commit/3d2a644d0ecf3d5c9dcc9547214b45941e9d73b1))
* ignore type-only errored modules from module graph ([#7072](https://github.com/netlify/build/issues/7072)) ([96faaaf](https://github.com/netlify/build/commit/96faaaf3539123c23931275265faf57dc6d1f66d))

## [14.10.2](https://github.com/netlify/build/compare/edge-bundler-v14.10.1...edge-bundler-v14.10.2) (2026-05-12)


### Bug Fixes

* **deps:** replace external uuid with crypto.randomUUID() ([#7040](https://github.com/netlify/build/issues/7040)) ([68e1f30](https://github.com/netlify/build/commit/68e1f30b7d27ed5881b145100e33e1c681e13a8b))
* **deps:** update dependency esbuild to v0.28.0 ([#7056](https://github.com/netlify/build/issues/7056)) ([4ecb3a8](https://github.com/netlify/build/commit/4ecb3a8bec4e34c293eae2682f14e3be42a593a0))

## [14.10.1](https://github.com/netlify/build/compare/edge-bundler-v14.10.0...edge-bundler-v14.10.1) (2026-04-22)


### Bug Fixes

* allow HEAD as part of the `HTTPMethod` type ([#7033](https://github.com/netlify/build/issues/7033)) ([f2f5e77](https://github.com/netlify/build/commit/f2f5e77f9eae802deaa2524e914b9b9c775c227d))

## [14.10.0](https://github.com/netlify/build/compare/edge-bundler-v14.9.19...edge-bundler-v14.10.0) (2026-04-14)


### Features

* store function and routes configuration in edge functions tarball ([#7025](https://github.com/netlify/build/issues/7025)) ([63a96dc](https://github.com/netlify/build/commit/63a96dc79db7fc6fd5f0b0e0ae00d46d25f940e3))

## [14.9.19](https://github.com/netlify/build/compare/edge-bundler-v14.9.18...edge-bundler-v14.9.19) (2026-03-24)


### Bug Fixes

* don't fail tarball bundling on modules that don't exist if they are optional or caught ([#7001](https://github.com/netlify/build/issues/7001)) ([e3a2934](https://github.com/netlify/build/commit/e3a2934e9fb731c22fc3bb6a5da73c382a1446c3))
* only log tarball dry run results if eszip bundling was succesful ([#6986](https://github.com/netlify/build/issues/6986)) ([238ed96](https://github.com/netlify/build/commit/238ed96995038554a5c9cd4c6e2146b89f636d5b))
* rename root vendor directory when creating tarball bundle ([#6985](https://github.com/netlify/build/issues/6985)) ([66cba91](https://github.com/netlify/build/commit/66cba91f4a7059ca8e695e5339fe3abfb7c371a2))

## [14.9.18](https://github.com/netlify/build/compare/edge-bundler-v14.9.17...edge-bundler-v14.9.18) (2026-03-20)


### Bug Fixes

* **deps:** update dependency tar to v7.5.12 ([#6994](https://github.com/netlify/build/issues/6994)) ([2b0ba3b](https://github.com/netlify/build/commit/2b0ba3b536ca21143e23aec6d767552659414741))

## [14.9.17](https://github.com/netlify/build/compare/edge-bundler-v14.9.16...edge-bundler-v14.9.17) (2026-03-19)


### Bug Fixes

* edge bundling - tarball - add ./ prefix to tar entries to handle '@' prefixed filenames ([#6990](https://github.com/netlify/build/issues/6990)) ([8537ffa](https://github.com/netlify/build/commit/8537ffa233c40740a375e072693f3923764b97d6))

## [14.9.16](https://github.com/netlify/build/compare/edge-bundler-v14.9.15...edge-bundler-v14.9.16) (2026-03-17)


### Bug Fixes

* don't ignore deno info failures ([#6982](https://github.com/netlify/build/issues/6982)) ([d148ff0](https://github.com/netlify/build/commit/d148ff0e736ad2be2f127596f1d625aab8499dd0))
* ignore deno.json config when producing module graph for tarball bundle ([#6983](https://github.com/netlify/build/issues/6983)) ([9c4919f](https://github.com/netlify/build/commit/9c4919fc9cb2c4ca696dd3f3522514d3190db42b))

## [14.9.15](https://github.com/netlify/build/compare/edge-bundler-v14.9.14...edge-bundler-v14.9.15) (2026-03-10)


### Bug Fixes

* **deps:** update dependency esbuild to v0.27.3 ([#6945](https://github.com/netlify/build/issues/6945)) ([ddfe191](https://github.com/netlify/build/commit/ddfe19181b66a1b87dbf15f767a3f2da6b72e243))

## [14.9.14](https://github.com/netlify/build/compare/edge-bundler-v14.9.13...edge-bundler-v14.9.14) (2026-03-05)


### Bug Fixes

* skip AST traversal on non-nodes ([#6965](https://github.com/netlify/build/issues/6965)) ([bf5b717](https://github.com/netlify/build/commit/bf5b71794a9e0c75b52d1951fc2ace795ef8e61e))

## [14.9.13](https://github.com/netlify/build/compare/edge-bundler-v14.9.12...edge-bundler-v14.9.13) (2026-03-04)


### Bug Fixes

* handle jsx parsing in acorn ([#6960](https://github.com/netlify/build/issues/6960)) ([a7f56dc](https://github.com/netlify/build/commit/a7f56dc97a32c4a7941637df64a144949c70b5e0))

## [14.9.12](https://github.com/netlify/build/compare/edge-bundler-v14.9.11...edge-bundler-v14.9.12) (2026-02-25)


### Bug Fixes

* **deps:** update @netlify/serverless-functions-api to v2.10.0 for identity support ([#6952](https://github.com/netlify/build/issues/6952)) ([15d00dd](https://github.com/netlify/build/commit/15d00ddffb030be7b63dcb5c32975c7d94c4484e))

## [14.9.11](https://github.com/netlify/build/compare/edge-bundler-v14.9.10...edge-bundler-v14.9.11) (2026-02-24)


### Bug Fixes

* do not rewrite bare specifiers during tarball bundling ([#6947](https://github.com/netlify/build/issues/6947)) ([e8f65ab](https://github.com/netlify/build/commit/e8f65ab6430bcaa9772258a7edae7257630e8dfb))
* edge bundling - tarball - replace import assertions after deno vendoring ([#6948](https://github.com/netlify/build/issues/6948)) ([c94eb51](https://github.com/netlify/build/commit/c94eb51315858b3a80761d59e86d6e7ea5e0c7ea))

## [14.9.10](https://github.com/netlify/build/compare/edge-bundler-v14.9.9...edge-bundler-v14.9.10) (2026-02-18)


### Bug Fixes

* partially replace files with import assertions in the case of a parsing error ([#6934](https://github.com/netlify/build/issues/6934)) ([8db5782](https://github.com/netlify/build/commit/8db57829c479222865c8bd82b81b99945c01bf1a))

## [14.9.9](https://github.com/netlify/build/compare/edge-bundler-v14.9.8...edge-bundler-v14.9.9) (2026-02-17)


### Bug Fixes

* tarball bundling - import assertion replacement ([#6928](https://github.com/netlify/build/issues/6928)) ([7a5a649](https://github.com/netlify/build/commit/7a5a649d7045aa2c075b51cc097a28420e38d7b1))

## [14.9.8](https://github.com/netlify/build/compare/edge-bundler-v14.9.7...edge-bundler-v14.9.8) (2026-02-06)


### Bug Fixes

* **edge-bundler:** rewrite vendored npm bare specifiers in tarball bundles ([#6919](https://github.com/netlify/build/issues/6919)) ([3ed5378](https://github.com/netlify/build/commit/3ed537885a14ef786155eb90dfa7226e9ca26ed4))

## [14.9.7](https://github.com/netlify/build/compare/edge-bundler-v14.9.6...edge-bundler-v14.9.7) (2026-02-05)


### Bug Fixes

* **edge-bundler:** rewrite bare specifier imports to resolved URLs in tarball bundles ([#6916](https://github.com/netlify/build/issues/6916)) ([db6c0c1](https://github.com/netlify/build/commit/db6c0c12b3a70c24e9b69ded684fe42e19aacfcd))

## [14.9.6](https://github.com/netlify/build/compare/edge-bundler-v14.9.5...edge-bundler-v14.9.6) (2026-02-05)


### Bug Fixes

* **edge-bundler:** include sibling directory imports in tarball bundle ([#6915](https://github.com/netlify/build/issues/6915)) ([f279145](https://github.com/netlify/build/commit/f279145671b0607f9d586d8c459e21e6b3ec024c))

## [14.9.5](https://github.com/netlify/build/compare/edge-bundler-v14.9.4...edge-bundler-v14.9.5) (2026-01-30)


### Bug Fixes

* do not bundle Edge Functions - vendor dependencies in the tarball instead ([#6907](https://github.com/netlify/build/issues/6907)) ([c91b37c](https://github.com/netlify/build/commit/c91b37c61db0f20254da48ba3ce7f6fd18193b4c))

## [14.9.4](https://github.com/netlify/build/compare/edge-bundler-v14.9.3...edge-bundler-v14.9.4) (2026-01-21)


### Bug Fixes

* **deps:** update dependency tar to ^7.5.3 [security] ([#6881](https://github.com/netlify/build/issues/6881)) ([29f806c](https://github.com/netlify/build/commit/29f806ce0fc86bdca61fa0993efaf84d3c0cfa6c))

## [14.9.3](https://github.com/netlify/build/compare/edge-bundler-v14.9.2...edge-bundler-v14.9.3) (2026-01-14)


### Bug Fixes

* **edge-bundler:** include tarball in bundles when dry-run succeeds ([#6872](https://github.com/netlify/build/issues/6872)) ([edebe2f](https://github.com/netlify/build/commit/edebe2f12d4a3b01f9caad88f9588308858a6f01))

## [14.9.2](https://github.com/netlify/build/compare/edge-bundler-v14.9.1...edge-bundler-v14.9.2) (2025-12-17)


### Bug Fixes

* **deps:** update dependency esbuild to v0.27.2 ([#6846](https://github.com/netlify/build/issues/6846)) ([d4ed18e](https://github.com/netlify/build/commit/d4ed18efe49648932f89bfd367ae95d6ee8b31fc))

## [14.9.1](https://github.com/netlify/build/compare/edge-bundler-v14.9.0...edge-bundler-v14.9.1) (2025-12-04)


### Bug Fixes

* **deps:** update dependency esbuild to v0.27.0 ([#6761](https://github.com/netlify/build/issues/6761)) ([cfbb099](https://github.com/netlify/build/commit/cfbb0990109da2a7ae78c697b977fa13c6d92a00))
* **deps:** update dependency esbuild to v0.27.1 ([#6815](https://github.com/netlify/build/issues/6815)) ([26e8049](https://github.com/netlify/build/commit/26e804993923c200c2fdc13621c02c1bf06de607))

## [14.9.0](https://github.com/netlify/build/compare/edge-bundler-v14.8.7...edge-bundler-v14.9.0) (2025-11-21)


### Features

* add tarball bundling timing metric for Edge Functions and expose it via manifest/schema ([#6786](https://github.com/netlify/build/issues/6786)) ([e1c7e95](https://github.com/netlify/build/commit/e1c7e95a451b06d983fa3b9ac96eb41c39b6866f))

## [14.8.7](https://github.com/netlify/build/compare/edge-bundler-v14.8.6...edge-bundler-v14.8.7) (2025-11-11)


### Bug Fixes

* update deno run commands to set node-modules-dir to manual ([#6771](https://github.com/netlify/build/issues/6771)) ([64ce870](https://github.com/netlify/build/commit/64ce8700d93a48702e7cd6932a0fea03b0aac58a))

## [14.8.6](https://github.com/netlify/build/compare/edge-bundler-v14.8.5...edge-bundler-v14.8.6) (2025-11-04)


### Bug Fixes

* remove references to `edge_bundler_deno_v2` feature flag ([#6764](https://github.com/netlify/build/issues/6764)) ([1420b86](https://github.com/netlify/build/commit/1420b86f956fab19711231f1116f95abf2d054d5))

## [14.8.5](https://github.com/netlify/build/compare/edge-bundler-v14.8.4...edge-bundler-v14.8.5) (2025-11-03)


### Bug Fixes

* update edge_bundler_deno_v2 default value ([#6753](https://github.com/netlify/build/issues/6753)) ([30cd508](https://github.com/netlify/build/commit/30cd508fae3f8a38df5196f9cda1f6fd3ca9d253))

## [14.8.4](https://github.com/netlify/build/compare/edge-bundler-v14.8.3...edge-bundler-v14.8.4) (2025-10-30)


### Bug Fixes

* **deps:** update dependency esbuild to v0.25.11 ([#6748](https://github.com/netlify/build/issues/6748)) ([e3dee38](https://github.com/netlify/build/commit/e3dee38dd509e9bf7cd025bfbd710ad91a7161e7))
* offer backwards compatibility for Deno 1.x features ([#6751](https://github.com/netlify/build/issues/6751)) ([0c166f6](https://github.com/netlify/build/commit/0c166f686b757be94343ab7a671509d314f762c5))

## [14.8.3](https://github.com/netlify/build/compare/edge-bundler-v14.8.2...edge-bundler-v14.8.3) (2025-10-29)


### Bug Fixes

* revert - update edge_bundler_deno_v2 default value ([#6744](https://github.com/netlify/build/issues/6744)) ([6cc03cc](https://github.com/netlify/build/commit/6cc03cc3ed3dfdfe4727260b21aaf7252fc0779e))

## [14.8.2](https://github.com/netlify/build/compare/edge-bundler-v14.8.1...edge-bundler-v14.8.2) (2025-10-27)


### Bug Fixes

* update edge_bundler_deno_v2 default value ([#6738](https://github.com/netlify/build/issues/6738)) ([bb304c9](https://github.com/netlify/build/commit/bb304c9a97637d8a4c66a45f89044c25b3cfc419))

## [14.8.1](https://github.com/netlify/build/compare/edge-bundler-v14.8.0...edge-bundler-v14.8.1) (2025-10-27)


### Bug Fixes

* add dry-run feature flag for edge-function tarball generation ([#6712](https://github.com/netlify/build/issues/6712)) ([ac48c83](https://github.com/netlify/build/commit/ac48c838bd88a7898b4282837a9e7513d7200e37))

## [14.8.0](https://github.com/netlify/build/compare/edge-bundler-v14.7.2...edge-bundler-v14.8.0) (2025-10-22)


### Features

* log warning for import assertion ([#6724](https://github.com/netlify/build/issues/6724)) ([0378894](https://github.com/netlify/build/commit/037889486b389fba70c3eded95740a0705e64b6c))

## [14.7.2](https://github.com/netlify/build/compare/edge-bundler-v14.7.1...edge-bundler-v14.7.2) (2025-10-22)


### Bug Fixes

* only target `file:` specifiers when extracting ESZIP ([#6722](https://github.com/netlify/build/issues/6722)) ([3f342bd](https://github.com/netlify/build/commit/3f342bdb9844e1691cd90fd3626c642ccf6f391a))

## [14.7.1](https://github.com/netlify/build/compare/edge-bundler-v14.7.0...edge-bundler-v14.7.1) (2025-10-21)


### Bug Fixes

* throw precise, actionable error when downloaded deno cli is unusable ([#6708](https://github.com/netlify/build/issues/6708)) ([27c4d71](https://github.com/netlify/build/commit/27c4d715c5d6af2b86eda549514ea3b6061daae7))

## [14.7.0](https://github.com/netlify/build/compare/edge-bundler-v14.6.0...edge-bundler-v14.7.0) (2025-10-21)


### Features

* add feature flag for Deno 2.x update ([#6720](https://github.com/netlify/build/issues/6720)) ([99236bd](https://github.com/netlify/build/commit/99236bd0daddf85f4de6f3e11ed3b057afe7738b))

## [14.6.0](https://github.com/netlify/build/compare/edge-bundler-v14.5.6...edge-bundler-v14.6.0) (2025-10-21)


### Features

* update edge functions bundling to Deno 2.x ([#6716](https://github.com/netlify/build/issues/6716)) ([4816b70](https://github.com/netlify/build/commit/4816b703d77a73ac643ed758ba831862f81d6036))

## [14.5.6](https://github.com/netlify/build/compare/edge-bundler-v14.5.5...edge-bundler-v14.5.6) (2025-09-24)


### Bug Fixes

* add missing --allow-import flag to deno run command in bundle function ([#6684](https://github.com/netlify/build/issues/6684)) ([8f0799b](https://github.com/netlify/build/commit/8f0799b97377689fba6567b98d2b31f6c08cffa8))
* **edge-bundler:** update bootstrap API call for v2.15.0+ compatibility ([#6682](https://github.com/netlify/build/issues/6682)) ([165067e](https://github.com/netlify/build/commit/165067e265c790916e25f2b34c6f2eec688956dd))

## [14.5.5](https://github.com/netlify/build/compare/edge-bundler-v14.5.4...edge-bundler-v14.5.5) (2025-09-24)


### Bug Fixes

* **deps:** update dependency esbuild to v0.25.10 ([#6674](https://github.com/netlify/build/issues/6674)) ([45cb6eb](https://github.com/netlify/build/commit/45cb6eb8050f99727d6c8963a88e240cf566635c))

## [14.5.4](https://github.com/netlify/build/compare/edge-bundler-v14.5.3...edge-bundler-v14.5.4) (2025-09-02)


### Bug Fixes

* use stable edge functions bootstrap package for globalThis.Netlify ([#6609](https://github.com/netlify/build/issues/6609)) ([78582a2](https://github.com/netlify/build/commit/78582a22db98c3c26307c816ff8ff70ca2d3e6a2))

## [14.5.3](https://github.com/netlify/build/compare/edge-bundler-v14.5.2...edge-bundler-v14.5.3) (2025-08-27)


### Bug Fixes

* **deps:** update dependency esbuild to v0.25.9 ([#6631](https://github.com/netlify/build/issues/6631)) ([b26f7b6](https://github.com/netlify/build/commit/b26f7b6c1474f6c5e79849d6c9e22ef16615db10))

## [14.5.2](https://github.com/netlify/build/compare/edge-bundler-v14.5.1...edge-bundler-v14.5.2) (2025-08-12)


### Bug Fixes

* use gzip compression for the tarball generation ([#6618](https://github.com/netlify/build/issues/6618)) ([c1afdd9](https://github.com/netlify/build/commit/c1afdd9e3b46124fc06687d3c4670710b65ac6a1))

## [14.5.1](https://github.com/netlify/build/compare/edge-bundler-v14.5.0...edge-bundler-v14.5.1) (2025-08-11)


### Bug Fixes

* fix generation of EF tar file ([#6616](https://github.com/netlify/build/issues/6616)) ([bdfec9a](https://github.com/netlify/build/commit/bdfec9a8c223bc58598b3482e91468f863b93b72))

## [14.5.0](https://github.com/netlify/build/compare/edge-bundler-v14.4.1...edge-bundler-v14.5.0) (2025-08-06)


### Features

* allow `tar` format in edge functions manifest ([#6603](https://github.com/netlify/build/issues/6603)) ([dbac547](https://github.com/netlify/build/commit/dbac547fa28a20f5b664d1b33345c2648f66ea22))

## [14.4.1](https://github.com/netlify/build/compare/edge-bundler-v14.4.0...edge-bundler-v14.4.1) (2025-08-04)


### Bug Fixes

* use correct type when validating EF header regex ([#6602](https://github.com/netlify/build/issues/6602)) ([e503dc9](https://github.com/netlify/build/commit/e503dc9dde319dd3bab17fbb63f51c63b7beb856))

## [14.4.0](https://github.com/netlify/build/compare/edge-bundler-v14.3.0...edge-bundler-v14.4.0) (2025-07-31)


### Features

* emit system log on import assertions ([#6590](https://github.com/netlify/build/issues/6590)) ([1cd7909](https://github.com/netlify/build/commit/1cd790940e316ac2bf16ec5bf60620022a55272f))

## [14.3.0](https://github.com/netlify/build/compare/edge-bundler-v14.2.2...edge-bundler-v14.3.0) (2025-07-31)


### Features

* generate edge function tarballs ([#6568](https://github.com/netlify/build/issues/6568)) ([a5e2746](https://github.com/netlify/build/commit/a5e27466736430e9f997d5bc42d2105d478c618f))

## [14.2.2](https://github.com/netlify/build/compare/edge-bundler-v14.2.1...edge-bundler-v14.2.2) (2025-07-11)


### Bug Fixes

* stop adding start/end chars to header patterns ([#6547](https://github.com/netlify/build/issues/6547)) ([de51c14](https://github.com/netlify/build/commit/de51c14c8b4ff120c47ab873ebe034c81609bb0c))

## [14.2.1](https://github.com/netlify/build/compare/edge-bundler-v14.2.0...edge-bundler-v14.2.1) (2025-07-11)


### Bug Fixes

* rename edge functions manifest property ([#6544](https://github.com/netlify/build/issues/6544)) ([0a9271d](https://github.com/netlify/build/commit/0a9271d517476f3426cac8e79403bb0d87dda49d))

## [14.2.0](https://github.com/netlify/build/compare/edge-bundler-v14.1.0...edge-bundler-v14.2.0) (2025-07-11)


### Features

* add `headers` to edge functions manifest validation ([#6542](https://github.com/netlify/build/issues/6542)) ([f0004f3](https://github.com/netlify/build/commit/f0004f329ba2e82e14462b29b9267383fecb058b))

## [14.1.0](https://github.com/netlify/build/compare/edge-bundler-v14.0.7...edge-bundler-v14.1.0) (2025-07-11)


### Features

* match edge functions on headers ([#6501](https://github.com/netlify/build/issues/6501)) ([23d5dce](https://github.com/netlify/build/commit/23d5dce31d85b4618dc496c53577fd43fb64d317))

## [14.0.7](https://github.com/netlify/build/compare/edge-bundler-v14.0.6...edge-bundler-v14.0.7) (2025-07-08)


### Bug Fixes

* **deps:** update dependency esbuild to v0.25.6 ([#6531](https://github.com/netlify/build/issues/6531)) ([c4dfe7c](https://github.com/netlify/build/commit/c4dfe7c754cfd761e35025cad01820add4bc42c9))

## [14.0.6](https://github.com/netlify/build/compare/edge-bundler-v14.0.5...edge-bundler-v14.0.6) (2025-06-05)


### Bug Fixes

* **deps:** update dependency esbuild to v0.25.5 ([#6431](https://github.com/netlify/build/issues/6431)) ([d87fcb5](https://github.com/netlify/build/commit/d87fcb5faa2b1d21b8d72dc33bf6f8934c921042))

## [14.0.5](https://github.com/netlify/build/compare/edge-bundler-v14.0.4...edge-bundler-v14.0.5) (2025-05-29)


### Bug Fixes

* **deps:** update dependency @import-maps/resolve to v2 ([#6365](https://github.com/netlify/build/issues/6365)) ([5c0da95](https://github.com/netlify/build/commit/5c0da95c3a3d1aa84214da347c7e51f2ce4764e8))
* remove node-fetch from edge-bundler package ([#6381](https://github.com/netlify/build/issues/6381)) ([354f1b1](https://github.com/netlify/build/commit/354f1b1ff104299214eb5d2a010f5430ca2581df))
* upgrade @types/node to v18 ([#6400](https://github.com/netlify/build/issues/6400)) ([efcc052](https://github.com/netlify/build/commit/efcc052daf4eeb57392e76f1e971422158ec5fab))

## [14.0.4](https://github.com/netlify/build/compare/edge-bundler-v14.0.3...edge-bundler-v14.0.4) (2025-05-20)


### Bug Fixes

* **deps:** update dependency find-up to v7 ([#6341](https://github.com/netlify/build/issues/6341)) ([49aca1a](https://github.com/netlify/build/commit/49aca1a6917aba7d7bed963a8c7f313d5dd39838))
* **deps:** upgrade execa to v8 ([#6301](https://github.com/netlify/build/issues/6301)) ([1f93c17](https://github.com/netlify/build/commit/1f93c179b7f48c5141456f1645156cd6b3909e3b))

## [14.0.3](https://github.com/netlify/build/compare/edge-bundler-v14.0.2...edge-bundler-v14.0.3) (2025-05-20)


### Bug Fixes

* **deps:** update dependency get-port to v7 ([#6329](https://github.com/netlify/build/issues/6329)) ([2f1e255](https://github.com/netlify/build/commit/2f1e255db68a2d1fa0435759b203bfbe3b51f4a2))
* **deps:** update dependency p-retry to v6 ([#6321](https://github.com/netlify/build/issues/6321)) ([a0ba9d6](https://github.com/netlify/build/commit/a0ba9d68b3d2d4caaa2652fbccb4265b51fa6126))

## [14.0.2](https://github.com/netlify/build/compare/edge-bundler-v14.0.1...edge-bundler-v14.0.2) (2025-05-16)


### Bug Fixes

* **deps:** update dependency archiver to v7 ([#6273](https://github.com/netlify/build/issues/6273)) ([a14b9d5](https://github.com/netlify/build/commit/a14b9d5334f82bcea3b2504c43ff371015b3164d))

## [14.0.1](https://github.com/netlify/build/compare/edge-bundler-v14.0.0...edge-bundler-v14.0.1) (2025-05-15)


### Bug Fixes

* **deps:** update dependency uuid to v11 ([#6309](https://github.com/netlify/build/issues/6309)) ([d6471d0](https://github.com/netlify/build/commit/d6471d0a05a9d3b49b8b5a0ee500279d72ab3c92))

## [14.0.0](https://github.com/netlify/build/compare/edge-bundler-v13.0.3...edge-bundler-v14.0.0) (2025-05-14)


### ⚠ BREAKING CHANGES

* end of support for v14 and v16 ([#6223](https://github.com/netlify/build/issues/6223))

### Features

* end of support for v14 and v16 ([#6223](https://github.com/netlify/build/issues/6223)) ([9917ef4](https://github.com/netlify/build/commit/9917ef4eb0bd47162e33aa432be7c9fa3fa462c4))

## [13.0.3](https://github.com/netlify/build/compare/edge-bundler-v13.0.2...edge-bundler-v13.0.3) (2025-05-08)


### Bug Fixes

* **deps:** update dependency esbuild to v0.25.3 ([#6216](https://github.com/netlify/build/issues/6216)) ([ddd27b7](https://github.com/netlify/build/commit/ddd27b7f895acb8874efcc78d507048fb8bf2fbf))
* **deps:** update dependency esbuild to v0.25.4 ([#6282](https://github.com/netlify/build/issues/6282)) ([6099258](https://github.com/netlify/build/commit/6099258ec3d085a7e1e33042d435edf5880c8fdb))

## [13.0.2](https://github.com/netlify/build/compare/edge-bundler-v13.0.1...edge-bundler-v13.0.2) (2025-04-10)


### Bug Fixes

* **edge-bundler:** only parse a file once for it's npm specifiers ([#6196](https://github.com/netlify/build/issues/6196)) ([bbe9313](https://github.com/netlify/build/commit/bbe93132d12b11afd98dfca25b8339004d99a2b2))

## [13.0.1](https://github.com/netlify/build/compare/edge-bundler-v13.0.0...edge-bundler-v13.0.1) (2025-04-09)


### Bug Fixes

* swap from read-package-up to read-pkg-up ([#6189](https://github.com/netlify/build/issues/6189)) ([b6fa012](https://github.com/netlify/build/commit/b6fa0125695cd2b240690039610dc39f4bcc48e4))

## [13.0.0](https://github.com/netlify/build/compare/edge-bundler-v12.4.0...edge-bundler-v13.0.0) (2025-04-08)


### ⚠ BREAKING CHANGES

* support package.json.exports field for npm dependencies used within Netlify Edge Functions ([#6167](https://github.com/netlify/build/issues/6167))

### Features

* support package.json.exports field for npm dependencies used within Netlify Edge Functions ([#6167](https://github.com/netlify/build/issues/6167)) ([aab5b2d](https://github.com/netlify/build/commit/aab5b2da187f5eff5198ab61b72bc8e818a45e97))

## [12.4.0](https://github.com/netlify/build/compare/edge-bundler-v12.3.3...edge-bundler-v12.4.0) (2025-03-28)


### Features

* update deno version range to include v2 ([#6118](https://github.com/netlify/build/issues/6118)) ([297177f](https://github.com/netlify/build/commit/297177f56ac64c27ac3393f12d1129ce73d8177c))

## [12.3.3](https://github.com/netlify/build/compare/edge-bundler-v12.3.2...edge-bundler-v12.3.3) (2025-03-19)


### Bug Fixes

* **deps:** remove 2 unused deps and 20 unused dev deps ([#6097](https://github.com/netlify/build/issues/6097)) ([99ec56a](https://github.com/netlify/build/commit/99ec56a5bdc8f57d27dfe0f2739381961b382a87))

## [12.3.2](https://github.com/netlify/build/compare/edge-bundler-v12.3.1...edge-bundler-v12.3.2) (2025-01-08)


### Bug Fixes

* **deps:** update dependency p-wait-for to v5 ([#5970](https://github.com/netlify/build/issues/5970)) ([58635be](https://github.com/netlify/build/commit/58635bee5bcf2074d770f9836faa419e22eb2569))

## [12.3.1](https://github.com/netlify/build/compare/edge-bundler-v12.3.0...edge-bundler-v12.3.1) (2024-12-14)


### Bug Fixes

* **deps:** pin @vercel/nft due to breaking change in patch ([#5944](https://github.com/netlify/build/issues/5944)) ([e8e29f0](https://github.com/netlify/build/commit/e8e29f027b09631b7c66dee35c874f8533003d46))

## [12.3.0](https://github.com/netlify/build/compare/edge-bundler-v12.2.3...edge-bundler-v12.3.0) (2024-12-11)


### Features

* add node 22 to supported versions list ([#5917](https://github.com/netlify/build/issues/5917)) ([5455393](https://github.com/netlify/build/commit/545539369a3f1a0e9d2036df7d41a8bed1df8272))


### Bug Fixes

* catch and ignore .kill exceptions and don't force timeout kill in windows ([#5932](https://github.com/netlify/build/issues/5932)) ([7ea3e7b](https://github.com/netlify/build/commit/7ea3e7b70a42b4b911d8fbd966fe0d223ee0b5e6))
* update DENO_VERSION_RANGE ([#5929](https://github.com/netlify/build/issues/5929)) ([5bb784a](https://github.com/netlify/build/commit/5bb784a814b472462ea972cdd9b81048f36c2c29))

## [12.2.3](https://github.com/netlify/build/compare/edge-bundler-v12.2.2...edge-bundler-v12.2.3) (2024-08-05)


### Bug Fixes

* handle non node: prefixed Node.js builtins when no npm specifiers were found ([#5785](https://github.com/netlify/build/issues/5785)) ([afdb4ac](https://github.com/netlify/build/commit/afdb4ac1c910c44cfbc1589e98d2dd6510e21bc2))

## [12.2.2](https://github.com/netlify/build/compare/edge-bundler-v12.2.1...edge-bundler-v12.2.2) (2024-07-11)


### Bug Fixes

* disable config discovery when executing "Deno code" in node_modules directory ([#5767](https://github.com/netlify/build/issues/5767)) ([418d926](https://github.com/netlify/build/commit/418d92673f908e63383389bf80bd20a9079c93d1))

## [12.2.1](https://github.com/netlify/build/compare/edge-bundler-v12.2.0...edge-bundler-v12.2.1) (2024-07-11)


### Bug Fixes

* pin version of Deno CLI ([#5762](https://github.com/netlify/build/issues/5762)) ([379a44d](https://github.com/netlify/build/commit/379a44d70aaca1ebd887e8ce5e705fa794a4564f))

## [12.2.0](https://github.com/netlify/build/compare/edge-bundler-v12.1.1...edge-bundler-v12.2.0) (2024-07-04)


### Features

* support 'pattern' in inline edge function config ([#5749](https://github.com/netlify/build/issues/5749)) ([c7a86d6](https://github.com/netlify/build/commit/c7a86d611b82e424bec5bad76d6d647a04dfe4ac))

## [12.1.1](https://github.com/netlify/build/compare/edge-bundler-v12.1.0...edge-bundler-v12.1.1) (2024-06-24)


### Bug Fixes

* combine functions from Frameworks API and internal directories ([#5734](https://github.com/netlify/build/issues/5734)) ([9a087b1](https://github.com/netlify/build/commit/9a087b1a8f8142321b144afb1e5358723369ac4b))

## [12.1.0](https://github.com/netlify/build/compare/edge-bundler-v12.0.1...edge-bundler-v12.1.0) (2024-06-24)


### Features

* add Frameworks API ([#5668](https://github.com/netlify/build/issues/5668)) ([ec3bcc8](https://github.com/netlify/build/commit/ec3bcc88165ae6b1be1145a5bded9f538afd5bdb))

## [12.0.1](https://github.com/netlify/build/compare/edge-bundler-v12.0.0...edge-bundler-v12.0.1) (2024-05-14)


### Bug Fixes

* **deps:** update dependency @vercel/nft to ^0.27.0 ([#5630](https://github.com/netlify/build/issues/5630)) ([da449eb](https://github.com/netlify/build/commit/da449eb0085e52b19db72d37a9aad11f4b66b04a))
* **deps:** update dependency esbuild to v0.21.2 ([#5639](https://github.com/netlify/build/issues/5639)) ([4f3c398](https://github.com/netlify/build/commit/4f3c3982229cffdfff810253d87581fa8ec6f204))

## [12.0.0](https://github.com/netlify/build/compare/edge-bundler-v11.4.0...edge-bundler-v12.0.0) (2024-04-23)


### ⚠ BREAKING CHANGES

* provide import maps when starting the isolate, not server (netlify/edge-bundler#548)
* `generateManifest` exported method now returns an object with a `manifest` property
* support npm modules when serving (netlify/edge-bundler#475)

### Features

* add `ModuleGraph` type (netlify/edge-bundler[#528](https://github.com/netlify/build/issues/528)) ([078f0e1](https://github.com/netlify/build/commit/078f0e1c21331fd17f89e3c4859047ca80691ae1))
* add `path` to manifest (netlify/edge-bundler[#455](https://github.com/netlify/build/issues/455)) ([7d3da79](https://github.com/netlify/build/commit/7d3da79591f9c3b138f1bad47921352607e360fb))
* add `rootPath` for monorepo setups (netlify/edge-bundler[#521](https://github.com/netlify/build/issues/521)) ([79a94ae](https://github.com/netlify/build/commit/79a94ae4a88bfcd3d1e4303084bd1793e8483875))
* add support for JSON imports (netlify/edge-bundler[#513](https://github.com/netlify/build/issues/513)) ([c1169f7](https://github.com/netlify/build/commit/c1169f7fde1e0d99d71795f16b47cdd953903cbc))
* add support for npm modules (netlify/edge-bundler[#454](https://github.com/netlify/build/issues/454)) ([91847c7](https://github.com/netlify/build/commit/91847c7c978d9cc929a1004ab6333cda06fc8c4c))
* allow custom `stderr` and `stdout` in server (netlify/edge-bundler[#564](https://github.com/netlify/build/issues/564)) ([b2ad700](https://github.com/netlify/build/commit/b2ad700dcfa643c5e1ae44a37f29d59984c70953))
* allow injecting user-facing logger (netlify/edge-bundler[#493](https://github.com/netlify/build/issues/493)) ([f48bc6e](https://github.com/netlify/build/commit/f48bc6eb794947abddcf9cbe042c6771939e8227))
* detect Typescript typings for NPM modules and reference them from barrel files (netlify/edge-bundler[#505](https://github.com/netlify/build/issues/505)) ([feb4b15](https://github.com/netlify/build/commit/feb4b153aa0e4646f35035a27587a1108a80cc2d))
* match on http methods (netlify/edge-bundler[#458](https://github.com/netlify/build/issues/458)) ([af7bda1](https://github.com/netlify/build/commit/af7bda196d5b5b79bae923b99c0524d61666f631))
* provide import maps when starting the isolate, not server (netlify/edge-bundler[#548](https://github.com/netlify/build/issues/548)) ([53a9366](https://github.com/netlify/build/commit/53a93663cb451964e50ce208bfeb272e1e129436))
* ratelimit config from source (netlify/edge-bundler[#583](https://github.com/netlify/build/issues/583)) ([7a69f62](https://github.com/netlify/build/commit/7a69f62ae750bbe5f1caa5a581e5b30c66d245eb))
* remove `URLPattern` feature flag (netlify/edge-bundler[#460](https://github.com/netlify/build/issues/460)) ([cf3da0d](https://github.com/netlify/build/commit/cf3da0d4d00d3d4aa45d9a67d2273aa7cb4f2466))
* remove feature flag for PCRE engine (netlify/edge-bundler[#580](https://github.com/netlify/build/issues/580)) ([824d596](https://github.com/netlify/build/commit/824d596ef02061c8392f0939fdbc4d041bf1b86d))
* remove support for `npm:` prefix (netlify/edge-bundler[#472](https://github.com/netlify/build/issues/472)) ([306af45](https://github.com/netlify/build/commit/306af4513c29e66a1642565cf469b32eddfdeb0a))
* replace `glob-to-regexp` with `URLPattern` (netlify/edge-bundler[#392](https://github.com/netlify/build/issues/392)) ([8f18407](https://github.com/netlify/build/commit/8f184074f30fbc786ffb7a54fa2f9a68c94a6019))
* return `features` from server (netlify/edge-bundler[#481](https://github.com/netlify/build/issues/481)) ([ec14e99](https://github.com/netlify/build/commit/ec14e995a243946236d4839d0cf69f2326565db3))
* return declarations without function and unrouted functions (netlify/edge-bundler[#523](https://github.com/netlify/build/issues/523)) ([3bfd10e](https://github.com/netlify/build/commit/3bfd10ef66cde96342b0d84a186d0c554625de06))
* simplify `ImportMap` (netlify/edge-bundler[#453](https://github.com/netlify/build/issues/453)) ([84acc2f](https://github.com/netlify/build/commit/84acc2f512b2f82ded64d9cccd288598146f4fa2))
* support `@netlify/edge-functions` specifier (netlify/edge-bundler[#459](https://github.com/netlify/build/issues/459)) ([d585f3f](https://github.com/netlify/build/commit/d585f3f4e7a9443be982fb6bd1b0b042e4567685))
* support npm modules when serving (netlify/edge-bundler[#475](https://github.com/netlify/build/issues/475)) ([b67acea](https://github.com/netlify/build/commit/b67aceae4efcad92b851963c2ed0ddfee8e18621))
* support PCRE regexp engine (netlify/edge-bundler[#563](https://github.com/netlify/build/issues/563)) ([891f23a](https://github.com/netlify/build/commit/891f23ac5b4a115e44863a710b02c6069f2927f4))
* trace npm modules with NFT (netlify/edge-bundler[#499](https://github.com/netlify/build/issues/499)) ([07d8d7f](https://github.com/netlify/build/commit/07d8d7fa72199f95456126def1e64a90a02e5bf6))
* transform negative lookaheads (netlify/edge-bundler[#560](https://github.com/netlify/build/issues/560)) ([23d0b93](https://github.com/netlify/build/commit/23d0b935b7daae758ccf476b5bb029d16f297665))


### Bug Fixes

* **deps:** update dependency @vercel/nft to ^0.26.0 (netlify/edge-bundler[#551](https://github.com/netlify/build/issues/551)) ([b53a618](https://github.com/netlify/build/commit/b53a618e138984ddc212d52e02abc9df11b6aefe))
* **deps:** update dependency @vercel/nft to v0.24.4 (netlify/edge-bundler[#545](https://github.com/netlify/build/issues/545)) ([10170bc](https://github.com/netlify/build/commit/10170bca618e97ffa80488c9421babebf74be7b6))
* **deps:** update dependency @vercel/nft to v0.26.2 (netlify/edge-bundler[#559](https://github.com/netlify/build/issues/559)) ([a1ec43b](https://github.com/netlify/build/commit/a1ec43bfdf4123fa4172f205a0b545a0553131d9))
* **deps:** update dependency @vercel/nft to v0.26.3 (netlify/edge-bundler[#572](https://github.com/netlify/build/issues/572)) ([2177b09](https://github.com/netlify/build/commit/2177b090e14334918b524a0b9166b8b03092207b))
* **deps:** update dependency @vercel/nft to v0.26.4 (netlify/edge-bundler[#584](https://github.com/netlify/build/issues/584)) ([3dd122b](https://github.com/netlify/build/commit/3dd122be3de12fe711377892c709818d30147d19))
* **deps:** update dependency esbuild to v0.19.10 (netlify/edge-bundler[#554](https://github.com/netlify/build/issues/554)) ([2d62aad](https://github.com/netlify/build/commit/2d62aadd7df0bb4671364b4615a59d2142934161))
* **deps:** update dependency esbuild to v0.19.11 (netlify/edge-bundler[#556](https://github.com/netlify/build/issues/556)) ([62c50b3](https://github.com/netlify/build/commit/62c50b3265806ecf89509a6d483fa80c57ffaaa6))
* **deps:** update dependency esbuild to v0.19.4 (netlify/edge-bundler[#487](https://github.com/netlify/build/issues/487)) ([6ef6887](https://github.com/netlify/build/commit/6ef6887bdb34be4be9dff5afbc138b303a04147f))
* **deps:** update dependency esbuild to v0.19.5 (netlify/edge-bundler[#525](https://github.com/netlify/build/issues/525)) ([231fcf2](https://github.com/netlify/build/commit/231fcf269e944dac30f397e0ee18bcd31c9711c8))
* **deps:** update dependency esbuild to v0.19.6 (netlify/edge-bundler[#538](https://github.com/netlify/build/issues/538)) ([5388062](https://github.com/netlify/build/commit/538806246ba7e7f8de2bb98339488429b921cc2d))
* **deps:** update dependency esbuild to v0.19.8 (netlify/edge-bundler[#542](https://github.com/netlify/build/issues/542)) ([042925d](https://github.com/netlify/build/commit/042925d7e70d1529221e741919b99490edf2754c))
* **deps:** update dependency esbuild to v0.19.9 (netlify/edge-bundler[#550](https://github.com/netlify/build/issues/550)) ([0268a61](https://github.com/netlify/build/commit/0268a61aef87b643aa8a765d85b1431513799761))
* **deps:** update dependency esbuild to v0.20.0 (netlify/edge-bundler[#576](https://github.com/netlify/build/issues/576)) ([a003902](https://github.com/netlify/build/commit/a00390241bb9a43777294994f0ecd99f5bf92fa4))
* **deps:** update dependency esbuild to v0.20.1 (netlify/edge-bundler[#586](https://github.com/netlify/build/issues/586)) ([2c792a7](https://github.com/netlify/build/commit/2c792a7cc95e845bedc3053bc221aa5729ab1565))
* **deps:** update dependency esbuild to v0.20.2 (netlify/edge-bundler[#588](https://github.com/netlify/build/issues/588)) ([0ab15b6](https://github.com/netlify/build/commit/0ab15b6bfa07c38d751d69eac1561ce9694dc8fe))
* **deps:** update dependency jsonc-parser to v3.2.1 (netlify/edge-bundler[#573](https://github.com/netlify/build/issues/573)) ([6785035](https://github.com/netlify/build/commit/67850358a3ac868e938e929fcae4fb306e5417bc))
* **deps:** update dependency semver to v7.5.4 (netlify/edge-bundler[#445](https://github.com/netlify/build/issues/445)) ([e52a228](https://github.com/netlify/build/commit/e52a2289e8b62b05c1a3d6c8a6450144cfd7aeeb))
* **deps:** update dependency semver to v7.6.0 (netlify/edge-bundler[#577](https://github.com/netlify/build/issues/577)) ([52b4f36](https://github.com/netlify/build/commit/52b4f3667f80592a65fe2de53d505722b5c0fb6e))
* **deps:** update dependency uuid to v9.0.1 (netlify/edge-bundler[#489](https://github.com/netlify/build/issues/489)) ([2e8d39f](https://github.com/netlify/build/commit/2e8d39f7de7ab197288283ce0a85dc6b7c26b51d))
* detect .mjs files (netlify/edge-bundler[#483](https://github.com/netlify/build/issues/483)) ([a5b8113](https://github.com/netlify/build/commit/a5b81138eafcbb1c32571483098f08d7e07d3eb2))
* don't delete dist directory in between builds on local dev (netlify/edge-bundler[#512](https://github.com/netlify/build/issues/512)) ([7663bd5](https://github.com/netlify/build/commit/7663bd549c7c9b71577bf51d9db5db3c0a10d57d))
* enclose regexp when using PCRE (netlify/edge-bundler[#566](https://github.com/netlify/build/issues/566)) ([2e7154f](https://github.com/netlify/build/commit/2e7154fa39863b1458307a209f3f283e47acc759))
* ensure patterns match on whole path (netlify/edge-bundler[#442](https://github.com/netlify/build/issues/442)) ([5600df9](https://github.com/netlify/build/commit/5600df9ed5a55d15b9e4a709ca8e425fae503ea8))
* fix `ModuleGraph` type export (netlify/edge-bundler[#537](https://github.com/netlify/build/issues/537)) ([535068a](https://github.com/netlify/build/commit/535068ad9f16fd7888117a22fd2dc4c0a501a51c))
* give stable barrel file names (netlify/edge-bundler[#509](https://github.com/netlify/build/issues/509)) ([8e36cf5](https://github.com/netlify/build/commit/8e36cf5ece46d1816e85fdc866be0d900a5a118c))
* hide stack trace on syntax errors (netlify/edge-bundler[#464](https://github.com/netlify/build/issues/464)) ([7288803](https://github.com/netlify/build/commit/7288803dc75ecacaf7e4d9e92f3e4d4a6ba0bec4))
* mark invalid url patterns as user error (netlify/edge-bundler[#450](https://github.com/netlify/build/issues/450)) ([f3f6ab5](https://github.com/netlify/build/commit/f3f6ab5889fa517a11914c21799b6a6e3f29d56f))
* mute esbuild while parsing for NPM modules (netlify/edge-bundler[#497](https://github.com/netlify/build/issues/497)) ([7c7e23e](https://github.com/netlify/build/commit/7c7e23e494e95d83b1d6f9bba25f7f2bd898714f))
* NPM bundling should use ESM format (netlify/edge-bundler[#494](https://github.com/netlify/build/issues/494)) ([2496728](https://github.com/netlify/build/commit/2496728384b381fabf73ce4ae06c3913ea27dcd5))
* NPM parsing shouldn't try loading Deno URL imports (netlify/edge-bundler[#496](https://github.com/netlify/build/issues/496)) ([2946613](https://github.com/netlify/build/commit/2946613f06352c71e044a2d34cb32ba1e549c8ba))
* parse TSX files for module detection, define NODE_ENV, polyfill missing Node.js globals (netlify/edge-bundler[#519](https://github.com/netlify/build/issues/519)) ([612776e](https://github.com/netlify/build/commit/612776e41f58f63a9c2b3ae2cd03f18b87254675))
* parseConfig stumbling over `globalThis.Netlify` usage in global scope (netlify/edge-bundler[#427](https://github.com/netlify/build/issues/427)) ([539f6d3](https://github.com/netlify/build/commit/539f6d35e7a30dfe4435a435c8fc67ec9ced5d94))
* pin bootstrap version used in config extraction (netlify/edge-bundler[#469](https://github.com/netlify/build/issues/469)) ([21b0e96](https://github.com/netlify/build/commit/21b0e9663f71c535771dbf0b8a3cfa778f0749c2))
* pipe log output in server (netlify/edge-bundler[#568](https://github.com/netlify/build/issues/568)) ([1e0d3ad](https://github.com/netlify/build/commit/1e0d3ad6a302c5b37cd4b67a17d0d590ef99b171))
* prefer ESM if available (netlify/edge-bundler[#517](https://github.com/netlify/build/issues/517)) ([bd1f282](https://github.com/netlify/build/commit/bd1f282cdb97b4292b56995a3dcab7987eff4d94))
* prevent global namespace clash for `Buffer` (netlify/edge-bundler[#535](https://github.com/netlify/build/issues/535)) ([ac18d25](https://github.com/netlify/build/commit/ac18d25dd1e7e4310ce7aad9a83b90e469e4c844))
* relative path needs to be from directory, not from file (netlify/edge-bundler[#510](https://github.com/netlify/build/issues/510)) ([967bd67](https://github.com/netlify/build/commit/967bd67cff6d88684c6e0069275321d38ef010fe))
* remap `netlify:edge` specifier (netlify/edge-bundler[#467](https://github.com/netlify/build/issues/467)) ([f4e2838](https://github.com/netlify/build/commit/f4e2838ca9926c25fd222b2c0c741368ac85d231))
* remove npm_modules and fail_unsupported_regex flags (netlify/edge-bundler[#514](https://github.com/netlify/build/issues/514)) ([bbd8ce8](https://github.com/netlify/build/commit/bbd8ce81d465dd42069c0bdb4696ed81fe79c61c))
* respect import map files containing only scopes (netlify/edge-bundler[#495](https://github.com/netlify/build/issues/495)) ([94f3b54](https://github.com/netlify/build/commit/94f3b54194109e27616df0b03103c8d2ba7a490b))
* revert "feat: transform negative lookaheads" (netlify/edge-bundler[#561](https://github.com/netlify/build/issues/561)) ([adee482](https://github.com/netlify/build/commit/adee48293ef2dca1203b7e3385b4716c14e99838))
* support import maps in npm module resolution (netlify/edge-bundler[#471](https://github.com/netlify/build/issues/471)) ([ad78051](https://github.com/netlify/build/commit/ad78051b3572d419e872f8db801de06180809be6))

## [11.4.0](https://github.com/netlify/edge-bundler/compare/v11.3.0...v11.4.0) (2024-03-25)


### Features

* ratelimit config from source ([#583](https://github.com/netlify/edge-bundler/issues/583)) ([4f3a3d4](https://github.com/netlify/edge-bundler/commit/4f3a3d4ce51ef3422fa2bd04fe3172111b34ff42))


### Bug Fixes

* **deps:** update dependency @vercel/nft to v0.26.4 ([#584](https://github.com/netlify/edge-bundler/issues/584)) ([3b9e578](https://github.com/netlify/edge-bundler/commit/3b9e578d0b875d5dcd8040e0a1c4758e5d037501))
* **deps:** update dependency esbuild to v0.20.1 ([#586](https://github.com/netlify/edge-bundler/issues/586)) ([50edb15](https://github.com/netlify/edge-bundler/commit/50edb15a89aabbe1746897af57a68041f08b0e19))
* **deps:** update dependency esbuild to v0.20.2 ([#588](https://github.com/netlify/edge-bundler/issues/588)) ([9088602](https://github.com/netlify/edge-bundler/commit/90886029bd187562f59bb84aa37282593c1f4f47))

## [11.3.0](https://github.com/netlify/edge-bundler/compare/v11.2.2...v11.3.0) (2024-02-21)


### Features

* remove feature flag for PCRE engine ([#580](https://github.com/netlify/edge-bundler/issues/580)) ([7ba2769](https://github.com/netlify/edge-bundler/commit/7ba276991fc0de4062124c333d4517fc4093c3ab))


### Bug Fixes

* **deps:** update dependency @vercel/nft to v0.26.3 ([#572](https://github.com/netlify/edge-bundler/issues/572)) ([e9860c5](https://github.com/netlify/edge-bundler/commit/e9860c57bdfd0aea13f76ba15b98aea8e231e4ae))
* **deps:** update dependency esbuild to v0.20.0 ([#576](https://github.com/netlify/edge-bundler/issues/576)) ([0901b98](https://github.com/netlify/edge-bundler/commit/0901b98ec3b976de9014eb2dc9250e8d971157c1))
* **deps:** update dependency jsonc-parser to v3.2.1 ([#573](https://github.com/netlify/edge-bundler/issues/573)) ([c76d6d8](https://github.com/netlify/edge-bundler/commit/c76d6d8e30688b2719d0040cf7a888728b2f1dea))
* **deps:** update dependency semver to v7.6.0 ([#577](https://github.com/netlify/edge-bundler/issues/577)) ([dd0e231](https://github.com/netlify/edge-bundler/commit/dd0e23111e7b9577cc406f93fcd381bef6593356))

## [11.2.2](https://github.com/netlify/edge-bundler/compare/v11.2.1...v11.2.2) (2024-01-22)


### Bug Fixes

* pipe log output in server ([#568](https://github.com/netlify/edge-bundler/issues/568)) ([de9bff0](https://github.com/netlify/edge-bundler/commit/de9bff0ebc653eb1f936e95660dde5091b8da7d2))

## [11.2.1](https://github.com/netlify/edge-bundler/compare/v11.2.0...v11.2.1) (2024-01-19)


### Bug Fixes

* enclose regexp when using PCRE ([#566](https://github.com/netlify/edge-bundler/issues/566)) ([1057a31](https://github.com/netlify/edge-bundler/commit/1057a318ab8616c5968d1696502b7be5bf4dfdde))

## [11.2.0](https://github.com/netlify/edge-bundler/compare/v11.1.0...v11.2.0) (2024-01-16)


### Features

* allow custom `stderr` and `stdout` in server ([#564](https://github.com/netlify/edge-bundler/issues/564)) ([837027e](https://github.com/netlify/edge-bundler/commit/837027e1e98dad96047d0ba88e8b9d5d94e9f1d1))

## [11.1.0](https://github.com/netlify/edge-bundler/compare/v11.0.0...v11.1.0) (2024-01-15)


### Features

* support PCRE regexp engine ([#563](https://github.com/netlify/edge-bundler/issues/563)) ([14ecd17](https://github.com/netlify/edge-bundler/commit/14ecd178f9c035e38be02038b0186c45a8ae325f))
* transform negative lookaheads ([#560](https://github.com/netlify/edge-bundler/issues/560)) ([4cf6a5e](https://github.com/netlify/edge-bundler/commit/4cf6a5ef1e8627ffa317d6d2cf67229a070ff691))


### Bug Fixes

* **deps:** update dependency @vercel/nft to ^0.26.0 ([#551](https://github.com/netlify/edge-bundler/issues/551)) ([b733ed3](https://github.com/netlify/edge-bundler/commit/b733ed3c8c9d9efbd8b1cfb9e54271e4f02be52f))
* **deps:** update dependency @vercel/nft to v0.26.2 ([#559](https://github.com/netlify/edge-bundler/issues/559)) ([4433b46](https://github.com/netlify/edge-bundler/commit/4433b46bb5cb7d8d567632cdee3eea59e3ca5c3a))
* **deps:** update dependency esbuild to v0.19.10 ([#554](https://github.com/netlify/edge-bundler/issues/554)) ([bdf2291](https://github.com/netlify/edge-bundler/commit/bdf2291e85eb08565da7f904574986bac5b2ddcb))
* **deps:** update dependency esbuild to v0.19.11 ([#556](https://github.com/netlify/edge-bundler/issues/556)) ([f031c99](https://github.com/netlify/edge-bundler/commit/f031c99897312011053341027d2fa9450c88d6a5))
* revert "feat: transform negative lookaheads" ([#561](https://github.com/netlify/edge-bundler/issues/561)) ([99784f2](https://github.com/netlify/edge-bundler/commit/99784f2f3b669619de5c46702d827b89bd31890e))

## [11.0.0](https://github.com/netlify/edge-bundler/compare/v10.1.3...v11.0.0) (2023-12-11)


### ⚠ BREAKING CHANGES

* provide import maps when starting the isolate, not server ([#548](https://github.com/netlify/edge-bundler/issues/548))

### Features

* provide import maps when starting the isolate, not server ([#548](https://github.com/netlify/edge-bundler/issues/548)) ([7d500b9](https://github.com/netlify/edge-bundler/commit/7d500b9433ad205929c9b21253c8f6dcfa35c67c))


### Bug Fixes

* **deps:** update dependency @vercel/nft to v0.24.4 ([#545](https://github.com/netlify/edge-bundler/issues/545)) ([c06e234](https://github.com/netlify/edge-bundler/commit/c06e23470d8e3292c0fc0983f9e5ba2c7eb65e3a))
* **deps:** update dependency esbuild to v0.19.8 ([#542](https://github.com/netlify/edge-bundler/issues/542)) ([b596235](https://github.com/netlify/edge-bundler/commit/b596235d259c8ad317343c5a472bff783fb95ae1))
* **deps:** update dependency esbuild to v0.19.9 ([#550](https://github.com/netlify/edge-bundler/issues/550)) ([e41a990](https://github.com/netlify/edge-bundler/commit/e41a990bdf659fcb16e3c3f95b8e502eb86ba6a9))

## [10.1.3](https://github.com/netlify/edge-bundler/compare/v10.1.2...v10.1.3) (2023-11-20)


### Bug Fixes

* **deps:** update dependency esbuild to v0.19.6 ([#538](https://github.com/netlify/edge-bundler/issues/538)) ([0c0fad6](https://github.com/netlify/edge-bundler/commit/0c0fad6cb397d3edf4da2a48a3623415cf22f400))
* fix `ModuleGraph` type export ([#537](https://github.com/netlify/edge-bundler/issues/537)) ([0138d13](https://github.com/netlify/edge-bundler/commit/0138d138049e813074442fe3ede86f1faf12342c))

## [10.1.2](https://github.com/netlify/edge-bundler/compare/v10.1.1...v10.1.2) (2023-11-15)


### Bug Fixes

* prevent global namespace clash for `Buffer` ([#535](https://github.com/netlify/edge-bundler/issues/535)) ([e2a787f](https://github.com/netlify/edge-bundler/commit/e2a787ff3ffee6312eb5c7b0ddf755bb965cb5ab))

## [10.1.1](https://github.com/netlify/edge-bundler/compare/v10.1.0...v10.1.1) (2023-11-14)


### Bug Fixes

* parse TSX files for module detection, define NODE_ENV, polyfill missing Node.js globals ([#519](https://github.com/netlify/edge-bundler/issues/519)) ([6f69f35](https://github.com/netlify/edge-bundler/commit/6f69f35d7cc0472502d355dd6227281d08aaa5ae))

## [10.1.0](https://github.com/netlify/edge-bundler/compare/v10.0.0...v10.1.0) (2023-11-08)


### Features

* add `ModuleGraph` type ([#528](https://github.com/netlify/edge-bundler/issues/528)) ([11ff685](https://github.com/netlify/edge-bundler/commit/11ff68588bf84c1a32ec9d8460a3f030c82c23c8))

## [10.0.0](https://github.com/netlify/edge-bundler/compare/v9.5.0...v10.0.0) (2023-11-06)


### ⚠ BREAKING CHANGES

* `generateManifest` exported method now returns an object with a `manifest` property

### Features

* add `rootPath` for monorepo setups ([#521](https://github.com/netlify/edge-bundler/issues/521)) ([aeb76d3](https://github.com/netlify/edge-bundler/commit/aeb76d3bc4e5b07f495d90a134f30583d43c87d2))
* return declarations without function and unrouted functions ([#523](https://github.com/netlify/edge-bundler/issues/523)) ([45f04a7](https://github.com/netlify/edge-bundler/commit/45f04a772276ceb2294cf655ce8903ef0256dbb4))


### Bug Fixes

* **deps:** update dependency esbuild to v0.19.5 ([#525](https://github.com/netlify/edge-bundler/issues/525)) ([5c777cf](https://github.com/netlify/edge-bundler/commit/5c777cfc5099eb4bc4d1bb032cbddd9a15796f30))

## [9.5.0](https://github.com/netlify/edge-bundler/compare/v9.4.1...v9.5.0) (2023-10-30)


### Features

* add support for JSON imports ([#513](https://github.com/netlify/edge-bundler/issues/513)) ([d391d20](https://github.com/netlify/edge-bundler/commit/d391d20405373c0917f3bf839f8bbea386f8271b))


### Bug Fixes

* don't delete dist directory in between builds on local dev ([#512](https://github.com/netlify/edge-bundler/issues/512)) ([aa416ae](https://github.com/netlify/edge-bundler/commit/aa416aebec77086ba4d5bb530954ea24d930c29c))
* prefer ESM if available ([#517](https://github.com/netlify/edge-bundler/issues/517)) ([906ff87](https://github.com/netlify/edge-bundler/commit/906ff87559f90fee9f7290f47e3b4d3f2e424dd7))
* remove npm_modules and fail_unsupported_regex flags ([#514](https://github.com/netlify/edge-bundler/issues/514)) ([be1d7cc](https://github.com/netlify/edge-bundler/commit/be1d7cc74b5e76b282acccbffd4b8d74e830224d))

## [9.4.1](https://github.com/netlify/edge-bundler/compare/v9.4.0...v9.4.1) (2023-10-24)


### Bug Fixes

* relative path needs to be from directory, not from file ([#510](https://github.com/netlify/edge-bundler/issues/510)) ([e8304db](https://github.com/netlify/edge-bundler/commit/e8304dba06d6b65e93484df4f3b22196f18cfa1c))

## [9.4.0](https://github.com/netlify/edge-bundler/compare/v9.3.0...v9.4.0) (2023-10-23)


### Features

* detect Typescript typings for NPM modules and reference them from barrel files ([#505](https://github.com/netlify/edge-bundler/issues/505)) ([32f9e9e](https://github.com/netlify/edge-bundler/commit/32f9e9ee83e517ff534e4010156d852193fd3fd1))


### Bug Fixes

* give stable barrel file names ([#509](https://github.com/netlify/edge-bundler/issues/509)) ([a4edd93](https://github.com/netlify/edge-bundler/commit/a4edd93e3e71553f128fd867cca652e3395b3184))

## [9.3.0](https://github.com/netlify/edge-bundler/compare/v9.2.1...v9.3.0) (2023-10-16)


### Features

* trace npm modules with NFT ([#499](https://github.com/netlify/edge-bundler/issues/499)) ([d3d09ca](https://github.com/netlify/edge-bundler/commit/d3d09ca675230d279ad5f37fca5aba46896acc59))


### Bug Fixes

* respect import map files containing only scopes ([#495](https://github.com/netlify/edge-bundler/issues/495)) ([6812209](https://github.com/netlify/edge-bundler/commit/681220982a6cc5e2fb0ed5ccd9a189f5f96d2f22))

## [9.2.1](https://github.com/netlify/edge-bundler/compare/v9.2.0...v9.2.1) (2023-10-11)


### Bug Fixes

* mute esbuild while parsing for NPM modules ([#497](https://github.com/netlify/edge-bundler/issues/497)) ([6a3685e](https://github.com/netlify/edge-bundler/commit/6a3685e6d5d32690af0c4e0a0733c19287dbeaa6))
* NPM parsing shouldn't try loading Deno URL imports ([#496](https://github.com/netlify/edge-bundler/issues/496)) ([8278713](https://github.com/netlify/edge-bundler/commit/8278713bf6913650586a5dece0746be83315523e))

## [9.2.0](https://github.com/netlify/edge-bundler/compare/v9.1.0...v9.2.0) (2023-10-09)


### Features

* allow injecting user-facing logger ([#493](https://github.com/netlify/edge-bundler/issues/493)) ([95b4131](https://github.com/netlify/edge-bundler/commit/95b4131cccc42f9af6e1d904720cf9c3c926af8c))


### Bug Fixes

* **deps:** update dependency esbuild to v0.19.4 ([#487](https://github.com/netlify/edge-bundler/issues/487)) ([b54d948](https://github.com/netlify/edge-bundler/commit/b54d948df15be90abfe2425e4320e4aaaf9eef75))
* **deps:** update dependency uuid to v9.0.1 ([#489](https://github.com/netlify/edge-bundler/issues/489)) ([58e2ce9](https://github.com/netlify/edge-bundler/commit/58e2ce92f0f513ab8ab7aca3b3fc06bf73846fd3))
* detect .mjs files ([#483](https://github.com/netlify/edge-bundler/issues/483)) ([2a9024c](https://github.com/netlify/edge-bundler/commit/2a9024cb8a108b6f50f17db874b3ac82c1325111))
* NPM bundling should use ESM format ([#494](https://github.com/netlify/edge-bundler/issues/494)) ([6bb800f](https://github.com/netlify/edge-bundler/commit/6bb800f0b66f3d78a06ea9314b525da509c45385))

## [9.1.0](https://github.com/netlify/edge-bundler/compare/v9.0.0...v9.1.0) (2023-09-26)


### Features

* return `features` from server ([#481](https://github.com/netlify/edge-bundler/issues/481)) ([e135bb9](https://github.com/netlify/edge-bundler/commit/e135bb925d5af142dea3465813d1b8c6ccf5d4f8))

## [9.0.0](https://github.com/netlify/edge-bundler/compare/v8.20.0...v9.0.0) (2023-09-20)


### ⚠ BREAKING CHANGES

* support npm modules when serving ([#475](https://github.com/netlify/edge-bundler/issues/475))

### Features

* remove support for `npm:` prefix ([#472](https://github.com/netlify/edge-bundler/issues/472)) ([87478f0](https://github.com/netlify/edge-bundler/commit/87478f0300577b97da14c05a09e6b02d64c350a3))
* support npm modules when serving ([#475](https://github.com/netlify/edge-bundler/issues/475)) ([ec33cd7](https://github.com/netlify/edge-bundler/commit/ec33cd70b1c2b1fa29dcf183e6fa7ebf1825f685))

## [8.20.0](https://github.com/netlify/edge-bundler/compare/v8.19.1...v8.20.0) (2023-09-07)


### Features

* add support for npm modules ([#454](https://github.com/netlify/edge-bundler/issues/454)) ([3d8b3f3](https://github.com/netlify/edge-bundler/commit/3d8b3f342e9f075bbb17fe7fb80602ed377d1a46))


### Bug Fixes

* support import maps in npm module resolution ([#471](https://github.com/netlify/edge-bundler/issues/471)) ([3f4975e](https://github.com/netlify/edge-bundler/commit/3f4975e465a098e1699ab5e35f13524f9bbbd1c2))

## [8.19.1](https://github.com/netlify/edge-bundler/compare/v8.19.0...v8.19.1) (2023-09-06)


### Bug Fixes

* hide stack trace on syntax errors ([#464](https://github.com/netlify/edge-bundler/issues/464)) ([9261b8c](https://github.com/netlify/edge-bundler/commit/9261b8c13a07970be0e177aa6f1c4358ac862110))
* pin bootstrap version used in config extraction ([#469](https://github.com/netlify/edge-bundler/issues/469)) ([19d142d](https://github.com/netlify/edge-bundler/commit/19d142dcb17953e4c598626709662a2ddb6cf506))
* remap `netlify:edge` specifier ([#467](https://github.com/netlify/edge-bundler/issues/467)) ([9728d1a](https://github.com/netlify/edge-bundler/commit/9728d1a067cd791226eae2110e03897d2e0ac97b))

## [8.19.0](https://github.com/netlify/edge-bundler/compare/v8.18.0...v8.19.0) (2023-08-28)


### Features

* match on http methods ([#458](https://github.com/netlify/edge-bundler/issues/458)) ([72e8453](https://github.com/netlify/edge-bundler/commit/72e8453fe70f1b0d2e566b0faf58ccdecbe65518))
* remove `URLPattern` feature flag ([#460](https://github.com/netlify/edge-bundler/issues/460)) ([aa4d4ab](https://github.com/netlify/edge-bundler/commit/aa4d4abdd2458cfd7bd6d31d5ccb604815d642e6))
* support `@netlify/edge-functions` specifier ([#459](https://github.com/netlify/edge-bundler/issues/459)) ([3340ac6](https://github.com/netlify/edge-bundler/commit/3340ac64d9ced1a1bba638f40b053e290e580a8a))

## [8.18.0](https://github.com/netlify/edge-bundler/compare/v8.17.1...v8.18.0) (2023-08-17)


### Features

* add `path` to manifest ([#455](https://github.com/netlify/edge-bundler/issues/455)) ([fdbc09d](https://github.com/netlify/edge-bundler/commit/fdbc09de991638e5b452331416390cf219402ae2))
* simplify `ImportMap` ([#453](https://github.com/netlify/edge-bundler/issues/453)) ([12a1d45](https://github.com/netlify/edge-bundler/commit/12a1d45f9fa7d59b2259161aee23ef564b036fad))


### Bug Fixes

* **deps:** update dependency semver to v7.5.4 ([#445](https://github.com/netlify/edge-bundler/issues/445)) ([f1011af](https://github.com/netlify/edge-bundler/commit/f1011af32dd0ad9a394bddc4a6499c49a373bd7f))
* mark invalid url patterns as user error ([#450](https://github.com/netlify/edge-bundler/issues/450)) ([4363322](https://github.com/netlify/edge-bundler/commit/436332297ca31e8ab4ccb23b229729a67f21006a))

## [8.17.1](https://github.com/netlify/edge-bundler/compare/v8.17.0...v8.17.1) (2023-07-27)


### Bug Fixes

* ensure patterns match on whole path ([#442](https://github.com/netlify/edge-bundler/issues/442)) ([a9e1e11](https://github.com/netlify/edge-bundler/commit/a9e1e117f417894c9da21115674f6550872b3d10))
* parseConfig stumbling over `globalThis.Netlify` usage in global scope ([#427](https://github.com/netlify/edge-bundler/issues/427)) ([d829e70](https://github.com/netlify/edge-bundler/commit/d829e70e9c8220ee4d3013f6ee631a204bccb341))

## [8.17.0](https://github.com/netlify/edge-bundler/compare/v8.16.4...v8.17.0) (2023-07-26)


### Features

* replace `glob-to-regexp` with `URLPattern` ([#392](https://github.com/netlify/edge-bundler/issues/392)) ([ca6962d](https://github.com/netlify/edge-bundler/commit/ca6962daa37b2f2af44dd7d5f007efaec49dd8ba))

## [8.16.4](https://github.com/netlify/edge-bundler/compare/v8.16.3...v8.16.4) (2023-07-12)


### Bug Fixes

* set minimum deno version to `1.32.5` to support latest features in netlify bootstrap ([140b46d](https://github.com/netlify/edge-bundler/commit/140b46d4868a76645017264e3e1b74c646abe0d6))

## [8.16.3](https://github.com/netlify/edge-bundler/compare/v8.16.2...v8.16.3) (2023-07-10)


### Bug Fixes

* **deps:** update dependency semver to v7.5.3 ([#424](https://github.com/netlify/edge-bundler/issues/424)) ([364eefe](https://github.com/netlify/edge-bundler/commit/364eefeb7eff5dd76e613d553c4cb6e0b1410489))
* **deps:** update dependency semver to v7.5.4 ([#430](https://github.com/netlify/edge-bundler/issues/430)) ([30bd647](https://github.com/netlify/edge-bundler/commit/30bd647fade7407adbcb80aa65741a5c159a4e07))

## [8.16.2](https://github.com/netlify/edge-bundler/compare/v8.16.1...v8.16.2) (2023-06-07)


### Bug Fixes

* improvements to download process of deno ([#414](https://github.com/netlify/edge-bundler/issues/414)) ([8e1ecec](https://github.com/netlify/edge-bundler/commit/8e1ecec398f6588d6e6ede042168fc4df62cf0fd))

## [8.16.1](https://github.com/netlify/edge-bundler/compare/v8.16.0...v8.16.1) (2023-06-05)


### Bug Fixes

* update minimum version of semver to be ESM compatible ([#412](https://github.com/netlify/edge-bundler/issues/412)) ([f5f2695](https://github.com/netlify/edge-bundler/commit/f5f269552804b07754b1cb97d0f348d2a334f614))

## [8.16.0](https://github.com/netlify/edge-bundler/compare/v8.15.0...v8.16.0) (2023-05-30)


### Features

* support `node:` prefix ([#406](https://github.com/netlify/edge-bundler/issues/406)) ([0f7413f](https://github.com/netlify/edge-bundler/commit/0f7413f3e4921922ba82d1331cfb6d50ccafc2a6))

## [8.15.0](https://github.com/netlify/edge-bundler/compare/v8.14.2...v8.15.0) (2023-05-24)


### Features

* add support for excludedPattern ([#403](https://github.com/netlify/edge-bundler/issues/403)) ([39b29d5](https://github.com/netlify/edge-bundler/commit/39b29d5676432786dd83971fcc8e7cff00bea649))


### Bug Fixes

* **deps:** update dependency semver to v7.5.1 ([#397](https://github.com/netlify/edge-bundler/issues/397)) ([0858b14](https://github.com/netlify/edge-bundler/commit/0858b14c49fa958935e20284dda46f4f0c3fc795))

## [8.14.2](https://github.com/netlify/edge-bundler/compare/v8.14.1...v8.14.2) (2023-05-12)


### Bug Fixes

* remove del package ([e913e46](https://github.com/netlify/edge-bundler/commit/e913e4602cc3fa8d6931159280a24bf6986b782c))

## [8.14.1](https://github.com/netlify/edge-bundler/compare/v8.14.0...v8.14.1) (2023-05-05)


### Bug Fixes

* **deps:** update dependency regexp-tree to v0.1.27 ([#383](https://github.com/netlify/edge-bundler/issues/383)) ([0bec897](https://github.com/netlify/edge-bundler/commit/0bec897b48e96bf8da0a4374d95e6d7b66d5460c))
* **deps:** update dependency semver to v7.5.0 ([#385](https://github.com/netlify/edge-bundler/issues/385)) ([4c4e2df](https://github.com/netlify/edge-bundler/commit/4c4e2dfe14ecfb0fb2244dc0093cd2a9d1777c93))
* remove feature flag for execution order ([#381](https://github.com/netlify/edge-bundler/issues/381)) ([125c82c](https://github.com/netlify/edge-bundler/commit/125c82c56380bcdf36094408fa5b42da5698ebaa))
* remove FF edge_functions_invalid_config_throw ([#374](https://github.com/netlify/edge-bundler/issues/374)) ([8b4e65e](https://github.com/netlify/edge-bundler/commit/8b4e65e52ad24c75398050ac041f0a03b2b721a5))

## [8.14.0](https://github.com/netlify/edge-bundler/compare/v8.13.2...v8.14.0) (2023-05-02)


### Features

* add npm provenance ([#373](https://github.com/netlify/edge-bundler/issues/373)) ([9d798de](https://github.com/netlify/edge-bundler/commit/9d798de1bc646e64770c98e8c1720ba13b886e15))


### Bug Fixes

* add repro for customer case ([#366](https://github.com/netlify/edge-bundler/issues/366)) ([c91593f](https://github.com/netlify/edge-bundler/commit/c91593f5e7f0831e4cfe3c69d240d6044c8869c8))
* **deps:** update dependency regexp-tree to v0.1.25 ([#370](https://github.com/netlify/edge-bundler/issues/370)) ([29f8a89](https://github.com/netlify/edge-bundler/commit/29f8a89976263138e7ed42a4f192dd476f027557))
* ensure regular expressions are properly escaped ([#378](https://github.com/netlify/edge-bundler/issues/378)) ([214c3fb](https://github.com/netlify/edge-bundler/commit/214c3fbce7f425ad866f0ef737ea92eccc993aa2))
* types ([c91593f](https://github.com/netlify/edge-bundler/commit/c91593f5e7f0831e4cfe3c69d240d6044c8869c8))

## [8.13.2](https://github.com/netlify/edge-bundler/compare/v8.13.1...v8.13.2) (2023-04-12)


### Bug Fixes

* update eszip + std ([#364](https://github.com/netlify/edge-bundler/issues/364)) ([4b78e4c](https://github.com/netlify/edge-bundler/commit/4b78e4c5de8c3ec236a21afe5f14522fc11e1708))

## [8.13.1](https://github.com/netlify/edge-bundler/compare/v8.13.0...v8.13.1) (2023-04-10)


### Bug Fixes

* change the order of how edge functions are written to the manifest ([#357](https://github.com/netlify/edge-bundler/issues/357)) ([59d1c8c](https://github.com/netlify/edge-bundler/commit/59d1c8c38dd8858a00b9c033588e1be80c0a5515))
* remove duplicate functions and let .js take precedence ([#359](https://github.com/netlify/edge-bundler/issues/359)) ([bc52282](https://github.com/netlify/edge-bundler/commit/bc52282cda391bdfcb95798c1283041430a28482))
* revert slash validation and change validation message ([#343](https://github.com/netlify/edge-bundler/issues/343)) ([d032496](https://github.com/netlify/edge-bundler/commit/d0324960e241f02b39966ed14e9f7be9c089800f))

## [8.13.0](https://github.com/netlify/edge-bundler/compare/v8.12.3...v8.13.0) (2023-03-24)


### Features

* move non-route related ef configs to function_config in manifest ([#348](https://github.com/netlify/edge-bundler/issues/348)) ([c7b7042](https://github.com/netlify/edge-bundler/commit/c7b704212e4660ad90e6f1f5236db2eb9883b5c8))
* split user and internal ISC function configs ([#347](https://github.com/netlify/edge-bundler/issues/347)) ([c85a861](https://github.com/netlify/edge-bundler/commit/c85a861eff2b54d6447db522f209d59871e60ab1))

## [8.12.3](https://github.com/netlify/edge-bundler/compare/v8.12.2...v8.12.3) (2023-03-20)


### Bug Fixes

* mark validation error as user error ([4dec1b9](https://github.com/netlify/edge-bundler/commit/4dec1b961f5256fd63a220680d938d8f37567bd2))

## [8.12.2](https://github.com/netlify/edge-bundler/compare/v8.12.1...v8.12.2) (2023-03-17)


### Bug Fixes

* enforce leading slash in path and pattern ([#339](https://github.com/netlify/edge-bundler/issues/339)) ([5b1daf9](https://github.com/netlify/edge-bundler/commit/5b1daf94f6526c8eb465d406ae272c746cc2522a))

## [8.12.1](https://github.com/netlify/edge-bundler/compare/v8.12.0...v8.12.1) (2023-03-14)


### Bug Fixes

* ignore config blocks for undefined functions ([#337](https://github.com/netlify/edge-bundler/issues/337)) ([599c677](https://github.com/netlify/edge-bundler/commit/599c677689b9598ca1b69665e8b8fada5822f4a1))

## [8.12.0](https://github.com/netlify/edge-bundler/compare/v8.11.1...v8.12.0) (2023-03-13)


### Features

* export `mergeDeclarations` function ([#334](https://github.com/netlify/edge-bundler/issues/334)) ([a3b01c0](https://github.com/netlify/edge-bundler/commit/a3b01c08c5bcb734d7b66eedcdf45598abd87640))

## [8.11.1](https://github.com/netlify/edge-bundler/compare/v8.11.0...v8.11.1) (2023-03-10)


### Bug Fixes

* Updated bootstrap to the latest version ([#332](https://github.com/netlify/edge-bundler/issues/332)) ([614102d](https://github.com/netlify/edge-bundler/commit/614102d3e4d30b2c9e1cb83fdb894e14c5f334c4))

## [8.11.0](https://github.com/netlify/edge-bundler/compare/v8.10.0...v8.11.0) (2023-03-08)


### Features

* propagate onError config property to manifest ([#328](https://github.com/netlify/edge-bundler/issues/328)) ([bd804b2](https://github.com/netlify/edge-bundler/commit/bd804b214b0aa4cb44437a4b87e6a21b3bad602b))

## [8.10.0](https://github.com/netlify/edge-bundler/compare/v8.9.0...v8.10.0) (2023-03-08)


### Features

* populate generator field if edge function is from a config file ([#312](https://github.com/netlify/edge-bundler/issues/312)) ([0ee2e1d](https://github.com/netlify/edge-bundler/commit/0ee2e1d79596d0f3b71c455c329cf81c9da84f92))
* update bootstrap URL ([#329](https://github.com/netlify/edge-bundler/issues/329)) ([8b5dc3b](https://github.com/netlify/edge-bundler/commit/8b5dc3ba7a322bac53f820f4fbff82180af5337f))


### Bug Fixes

* throw errors when function or isc-config cannot be loaded ([#327](https://github.com/netlify/edge-bundler/issues/327)) ([cdac30d](https://github.com/netlify/edge-bundler/commit/cdac30d861b3bedd371c95e2914bee944777779d))

## [8.9.0](https://github.com/netlify/edge-bundler/compare/v8.8.1...v8.9.0) (2023-03-03)


### Features

* update bootstrap version ([#321](https://github.com/netlify/edge-bundler/issues/321)) ([88928c7](https://github.com/netlify/edge-bundler/commit/88928c7214012a6fd4ecf7641fb52fad8fa20d44))

## [8.8.1](https://github.com/netlify/edge-bundler/compare/v8.8.0...v8.8.1) (2023-03-02)


### Bug Fixes

* update std and eszip deps ([#316](https://github.com/netlify/edge-bundler/issues/316)) ([90a8a1d](https://github.com/netlify/edge-bundler/commit/90a8a1d2d34b31c48ad87dbf3f85da954f906289))

## [8.8.0](https://github.com/netlify/edge-bundler/compare/v8.7.0...v8.8.0) (2023-03-01)


### Features

* update bootstrap ([#303](https://github.com/netlify/edge-bundler/issues/303)) ([05feca7](https://github.com/netlify/edge-bundler/commit/05feca7100f9e80c3437df3ff313b81f23308886))

## [8.7.0](https://github.com/netlify/edge-bundler/compare/v8.6.0...v8.7.0) (2023-02-17)


### Features

* add generator field to edge function manifest ([#304](https://github.com/netlify/edge-bundler/issues/304)) ([5a59fcc](https://github.com/netlify/edge-bundler/commit/5a59fcca588ec77a9613047943601a2641b4fc88))

## [8.6.0](https://github.com/netlify/edge-bundler/compare/v8.5.0...v8.6.0) (2023-02-14)


### Features

* wrap regex validation in feature flag ([#302](https://github.com/netlify/edge-bundler/issues/302)) ([862994b](https://github.com/netlify/edge-bundler/commit/862994b3e6047b5a80d3fdc4c2663566a965cf5c))


### Bug Fixes

* migrate to Github Action's output files ([#300](https://github.com/netlify/edge-bundler/issues/300)) ([bf54378](https://github.com/netlify/edge-bundler/commit/bf54378dd05fd9ef4f3eda4a796a0b6cafc7fb4b))

## [8.5.0](https://github.com/netlify/edge-bundler/compare/v8.4.0...v8.5.0) (2023-02-10)


### Features

* validate pattern declarations ([#298](https://github.com/netlify/edge-bundler/issues/298)) ([d8c44a3](https://github.com/netlify/edge-bundler/commit/d8c44a363a6794950bf4d50cb691f0d6e6808a53))

## [8.4.0](https://github.com/netlify/edge-bundler/compare/v8.3.0...v8.4.0) (2023-01-18)


### Features

* update bootstrap version ([#296](https://github.com/netlify/edge-bundler/issues/296)) ([3bab80b](https://github.com/netlify/edge-bundler/commit/3bab80bc8b932c2e906d25c19874b5a11fa8a271))

## [8.3.0](https://github.com/netlify/edge-bundler/compare/v8.2.1...v8.3.0) (2023-01-18)


### Features

* remove `--unstable` flag from `serve` flags ([#294](https://github.com/netlify/edge-bundler/issues/294)) ([cb4c75d](https://github.com/netlify/edge-bundler/commit/cb4c75d27303fcec207ade5fb51c740940b574f5))

## [8.2.1](https://github.com/netlify/edge-bundler/compare/v8.2.0...v8.2.1) (2023-01-17)


### Bug Fixes

* trigger another release, 8.2.0 didnt work ([#292](https://github.com/netlify/edge-bundler/issues/292)) ([1fcb47a](https://github.com/netlify/edge-bundler/commit/1fcb47ad95b2448f1a79b6f580e90fe4cb71b37d))

## [8.2.0](https://github.com/netlify/edge-bundler/compare/v8.1.2...v8.2.0) (2023-01-17)


### Features

* rename x-deno- to x-nf- headers ([#290](https://github.com/netlify/edge-bundler/issues/290)) ([c6d8ae0](https://github.com/netlify/edge-bundler/commit/c6d8ae03e7773f16543935685ef32f9105071119))

## [8.1.2](https://github.com/netlify/edge-bundler/compare/v8.1.1...v8.1.2) (2023-01-11)


### Bug Fixes

* replace "items" with "additionalProperties" ([#284](https://github.com/netlify/edge-bundler/issues/284)) ([0fc76b7](https://github.com/netlify/edge-bundler/commit/0fc76b78ef9faf0b5c99ecdec4b7ef6910949a38))

## [8.1.1](https://github.com/netlify/edge-bundler/compare/v8.1.0...v8.1.1) (2023-01-09)


### Bug Fixes

* **deps:** update dependency ajv to v8.12.0 ([#282](https://github.com/netlify/edge-bundler/issues/282)) ([2b7c766](https://github.com/netlify/edge-bundler/commit/2b7c7667dc84df47002c055ad8a30b5a5c2acdf6))

## [8.1.0](https://github.com/netlify/edge-bundler/compare/v8.0.0...v8.1.0) (2023-01-06)


### Features

* move excluded_patterns into function_config ([#274](https://github.com/netlify/edge-bundler/issues/274)) ([98ccb6f](https://github.com/netlify/edge-bundler/commit/98ccb6f2535f470cae7436b2f175d53eb8b9ef78))

## [8.0.0](https://github.com/netlify/edge-bundler/compare/v7.1.0...v8.0.0) (2022-12-21)


### ⚠ BREAKING CHANGES

* make `config` export a plain object ([#273](https://github.com/netlify/edge-bundler/issues/273))

### Features

* make `config` export a plain object ([#273](https://github.com/netlify/edge-bundler/issues/273)) ([a6a48cf](https://github.com/netlify/edge-bundler/commit/a6a48cf1b64ff00e022e797e57c3bde89258a3a6))


### Bug Fixes

* print nice npm error message for npm: specifier as well ([#271](https://github.com/netlify/edge-bundler/issues/271)) ([70071de](https://github.com/netlify/edge-bundler/commit/70071de9ff6f0d89e455d868fd43e05ff83a3bfc))

## [7.1.0](https://github.com/netlify/edge-bundler/compare/v7.0.1...v7.1.0) (2022-12-20)


### Features

* add support for negative patterns ([#261](https://github.com/netlify/edge-bundler/issues/261)) ([646631a](https://github.com/netlify/edge-bundler/commit/646631af4593285ca8f081bd7581e5ecf0fe7de3))

## [7.0.1](https://github.com/netlify/edge-bundler/compare/v7.0.0...v7.0.1) (2022-12-19)


### Bug Fixes

* read other import map paths when one doesn't exist ([#268](https://github.com/netlify/edge-bundler/issues/268)) ([8410c1c](https://github.com/netlify/edge-bundler/commit/8410c1caf9c57edf9ebb6874dd06750626d94a8d))

## [7.0.0](https://github.com/netlify/edge-bundler/compare/v6.1.0...v7.0.0) (2022-12-19)


### ⚠ BREAKING CHANGES

* Both `bundle` and `serve` now expect an `importMapPaths` array containing a list of paths to any user-defined import map files

### Features

* add `importMapPaths` to `bundle` and `serve` ([#265](https://github.com/netlify/edge-bundler/issues/265)) ([dcbd7f7](https://github.com/netlify/edge-bundler/commit/dcbd7f7681f8971bd88e251669b7f09602ee0b9c))
* log failures when loading import map files ([#267](https://github.com/netlify/edge-bundler/issues/267)) ([138690b](https://github.com/netlify/edge-bundler/commit/138690b5e490b5d577f07c529bcbfb1379be4811))

## [6.1.0](https://github.com/netlify/edge-bundler/compare/v6.0.0...v6.1.0) (2022-12-14)


### Features

* add system logging for Deno config file ([#259](https://github.com/netlify/edge-bundler/issues/259)) ([27a628c](https://github.com/netlify/edge-bundler/commit/27a628c544514598f03247ceeb136d6e4667b0c2))

## [6.0.0](https://github.com/netlify/edge-bundler/compare/v5.5.0...v6.0.0) (2022-12-13)


### ⚠ BREAKING CHANGES

* The `serve` export now requires a `basePath` parameter

### Features

* add support for user-defined import maps ([#256](https://github.com/netlify/edge-bundler/issues/256)) ([436e10e](https://github.com/netlify/edge-bundler/commit/436e10ecf3f8df3cd8da6d8b2d8d78110668c82d))
* read Deno config behind feature flag ([#258](https://github.com/netlify/edge-bundler/issues/258)) ([5dc562a](https://github.com/netlify/edge-bundler/commit/5dc562a9a65081253c2702a890b0d01077e45fbe))

## [5.5.0](https://github.com/netlify/edge-bundler/compare/v5.4.0...v5.5.0) (2022-12-12)


### Features

* Update BOOTSTRAP_LATEST ([#254](https://github.com/netlify/edge-bundler/issues/254)) ([0f9e79a](https://github.com/netlify/edge-bundler/commit/0f9e79aca610141292707f75872b669ac9095eba))


### Bug Fixes

* do not transform paths when writing import map to disk ([#253](https://github.com/netlify/edge-bundler/issues/253)) ([277dc30](https://github.com/netlify/edge-bundler/commit/277dc3016490ab38525c0a67d750256e7c465da3))

## [5.4.0](https://github.com/netlify/edge-bundler/compare/v5.3.3...v5.4.0) (2022-12-09)


### Features

* use `netlify:import-map` specifier ([#246](https://github.com/netlify/edge-bundler/issues/246)) ([9f2a947](https://github.com/netlify/edge-bundler/commit/9f2a9473c77727671f3bc2fd9c8d31058848dece))

## [5.3.3](https://github.com/netlify/edge-bundler/compare/v5.3.2...v5.3.3) (2022-12-07)


### Bug Fixes

* add guard for import map with extraneous dist directory ([#243](https://github.com/netlify/edge-bundler/issues/243)) ([f0ac6d0](https://github.com/netlify/edge-bundler/commit/f0ac6d050ce31566045cbf8339b6f2a556b484df))
* generate valid file URL on Windows ([#245](https://github.com/netlify/edge-bundler/issues/245)) ([6a8a00b](https://github.com/netlify/edge-bundler/commit/6a8a00b0db5b82738774aec84336fc50326cc068))

## [5.3.2](https://github.com/netlify/edge-bundler/compare/v5.3.1...v5.3.2) (2022-12-06)


### Bug Fixes

* correct import_map attribute name in validation ([#241](https://github.com/netlify/edge-bundler/issues/241)) ([dfcd90f](https://github.com/netlify/edge-bundler/commit/dfcd90fc74a53112800c2db8c73e1cef374010ed))

## [5.3.1](https://github.com/netlify/edge-bundler/compare/v5.3.0...v5.3.1) (2022-12-06)


### Bug Fixes

* add `importMapURL` to manifest validation ([#239](https://github.com/netlify/edge-bundler/issues/239)) ([2ba1878](https://github.com/netlify/edge-bundler/commit/2ba1878765e219ba291bceb648bc50ee9bdb55c5))

## [5.3.0](https://github.com/netlify/edge-bundler/compare/v5.2.0...v5.3.0) (2022-12-06)


### Features

* save import map URL to manifest ([#235](https://github.com/netlify/edge-bundler/issues/235)) ([94c6ec6](https://github.com/netlify/edge-bundler/commit/94c6ec61fb3663790d4b2561794f4bdf25f2264c))
* support for multiple paths in in source configuration ([#230](https://github.com/netlify/edge-bundler/issues/230)) ([d4ec906](https://github.com/netlify/edge-bundler/commit/d4ec906edd311c4b5b137c6f2d3e4b564190d835))

## [5.2.0](https://github.com/netlify/edge-bundler/compare/v5.1.0...v5.2.0) (2022-12-06)


### Features

* update bootstrap_url ([#236](https://github.com/netlify/edge-bundler/issues/236)) ([d1f44d6](https://github.com/netlify/edge-bundler/commit/d1f44d6fd970d51b79ae57f57f906c34c58e5b54))

## [5.1.0](https://github.com/netlify/edge-bundler/compare/v5.0.0...v5.1.0) (2022-12-05)


### Features

* Update BOOTSTRAP_URL ([#233](https://github.com/netlify/edge-bundler/issues/233)) ([078009d](https://github.com/netlify/edge-bundler/commit/078009dca1828df177429d5f9a506c8e7106c86e))

## [5.0.0](https://github.com/netlify/edge-bundler/compare/v4.4.3...v5.0.0) (2022-11-28)


### ⚠ BREAKING CHANGES

* remove support for JavaScript bundles ([#224](https://github.com/netlify/edge-bundler/issues/224))
* move internal config file to Edge Bundler ([#219](https://github.com/netlify/edge-bundler/issues/219))

### Features

* mark custom layers as `externals` ([#225](https://github.com/netlify/edge-bundler/issues/225)) ([a68607b](https://github.com/netlify/edge-bundler/commit/a68607bd5a5e83e4b62ec483e1ce3e7fd33f1ba1))
* move internal config file to Edge Bundler ([#219](https://github.com/netlify/edge-bundler/issues/219)) ([08ce8a5](https://github.com/netlify/edge-bundler/commit/08ce8a591b105897f73a6e5c24d3d372e04ed574))
* remove support for JavaScript bundles ([#224](https://github.com/netlify/edge-bundler/issues/224)) ([d8f45b1](https://github.com/netlify/edge-bundler/commit/d8f45b16ce4739b9f6938421098646d970ac5ad8))


### Bug Fixes

* **deps:** update dependency p-retry to v5.1.2 ([#228](https://github.com/netlify/edge-bundler/issues/228)) ([e8a54e1](https://github.com/netlify/edge-bundler/commit/e8a54e11ea0c4c3468a9cacc8bea032407b647f3))

## [4.4.3](https://github.com/netlify/edge-bundler/compare/v4.4.2...v4.4.3) (2022-11-23)


### Bug Fixes

* deep merge in source and toml config ([#220](https://github.com/netlify/edge-bundler/issues/220)) ([e2789e3](https://github.com/netlify/edge-bundler/commit/e2789e3639fc92766efe8196aaa84366c54e84e9))

## [4.4.2](https://github.com/netlify/edge-bundler/compare/v4.4.1...v4.4.2) (2022-11-23)


### Bug Fixes

* update bootstrap to 637cf7ce9214b300099b3aa8 ([#217](https://github.com/netlify/edge-bundler/issues/217)) ([dfc4b24](https://github.com/netlify/edge-bundler/commit/dfc4b240550dc726fe52eb3fa4dba15fe1953166))

## [4.4.1](https://github.com/netlify/edge-bundler/compare/v4.4.0...v4.4.1) (2022-11-21)


### Bug Fixes

* update bootstrap to 637b7052e167bb00082f54f1 ([#215](https://github.com/netlify/edge-bundler/issues/215)) ([94ddc22](https://github.com/netlify/edge-bundler/commit/94ddc22ec4ae1f086be34a5babd413d0a8ba0ea6))

## [4.4.0](https://github.com/netlify/edge-bundler/compare/v4.3.2...v4.4.0) (2022-11-21)


### Features

* add manifest validation ([#208](https://github.com/netlify/edge-bundler/issues/208)) ([17ee035](https://github.com/netlify/edge-bundler/commit/17ee035f949db06d1c4c229e454fe553eae71ae0))

## [4.3.2](https://github.com/netlify/edge-bundler/compare/v4.3.1...v4.3.2) (2022-11-18)


### Bug Fixes

* tag edge function signature errors as user errors ([#209](https://github.com/netlify/edge-bundler/issues/209)) ([5d5a50f](https://github.com/netlify/edge-bundler/commit/5d5a50f08e2c926ad5ab7cc75dd3c879cd91f91c))

## [4.3.1](https://github.com/netlify/edge-bundler/compare/v4.3.0...v4.3.1) (2022-11-18)


### Bug Fixes

* update bootstrap version ([#206](https://github.com/netlify/edge-bundler/issues/206)) ([47c9510](https://github.com/netlify/edge-bundler/commit/47c95109a48d34302092a4bb4c1cdfc161ddf637))

## [4.3.0](https://github.com/netlify/edge-bundler/compare/v4.2.0...v4.3.0) (2022-11-18)


### Features

* validate edge function signature at build time ([#200](https://github.com/netlify/edge-bundler/issues/200)) ([2f81b01](https://github.com/netlify/edge-bundler/commit/2f81b019aa6df4f08bd3a450938880fc185ccc3d))

## [4.2.0](https://github.com/netlify/edge-bundler/compare/v4.1.0...v4.2.0) (2022-11-17)


### Features

* add `layer:` prefix to ESZIP loader ([#201](https://github.com/netlify/edge-bundler/issues/201)) ([4d0e8dd](https://github.com/netlify/edge-bundler/commit/4d0e8dd31ae2c764cf12a318e8dc25ea7ccebc0b))
* add detection + nice error message for npm import errors ([#195](https://github.com/netlify/edge-bundler/issues/195)) ([1389373](https://github.com/netlify/edge-bundler/commit/138937346db460bc90788049713a8f598bc196d2))


### Bug Fixes

* update bootstrap ([#202](https://github.com/netlify/edge-bundler/issues/202)) ([a314063](https://github.com/netlify/edge-bundler/commit/a314063469f966c8237cae808f1423e82e623d6a))

## [4.1.0](https://github.com/netlify/edge-bundler/compare/v4.0.2...v4.1.0) (2022-11-16)


### Features

* add support for custom layers ([#198](https://github.com/netlify/edge-bundler/issues/198)) ([ec3848b](https://github.com/netlify/edge-bundler/commit/ec3848be0851f75ebddc78d952469fb752ecbeee))

## [4.0.2](https://github.com/netlify/edge-bundler/compare/v4.0.1...v4.0.2) (2022-11-15)


### Bug Fixes

* update to newer version of bootstrap: 636e17c6f5c1ed0008150054 ([#196](https://github.com/netlify/edge-bundler/issues/196)) ([aa980a0](https://github.com/netlify/edge-bundler/commit/aa980a06130bfa9e9423b1a2f76baadba05fc628))

## [4.0.1](https://github.com/netlify/edge-bundler/compare/v4.0.0...v4.0.1) (2022-11-14)


### Bug Fixes

* log when module loading fails after max tries ([#193](https://github.com/netlify/edge-bundler/issues/193)) ([b25b4db](https://github.com/netlify/edge-bundler/commit/b25b4dbc0e59aade01fd74b23daf633acce3e476))

## [4.0.0](https://github.com/netlify/edge-bundler/compare/v3.1.1...v4.0.0) (2022-11-10)


### ⚠ BREAKING CHANGES

* replace `mode` property with `cache` (#190)

### Features

* replace `mode` property with `cache` ([#190](https://github.com/netlify/edge-bundler/issues/190)) ([5ca08c2](https://github.com/netlify/edge-bundler/commit/5ca08c278d27e77679b98562e6fb5cefc3901791))

## [3.1.1](https://github.com/netlify/edge-bundler/compare/v3.1.0...v3.1.1) (2022-11-04)


### Bug Fixes

* remove disallow-code-generation-from-strings flag ([#177](https://github.com/netlify/edge-bundler/issues/177)) ([d344992](https://github.com/netlify/edge-bundler/commit/d34499214be4311e28b9b2292b9ba714cd01c06b))

## [3.1.0](https://github.com/netlify/edge-bundler/compare/v3.0.1...v3.1.0) (2022-10-28)


### Features

* get config in server mode ([#175](https://github.com/netlify/edge-bundler/issues/175)) ([ea47d4e](https://github.com/netlify/edge-bundler/commit/ea47d4e569faf8bb5c9b3afedb4eab403b1ba598))

## [3.0.1](https://github.com/netlify/edge-bundler/compare/v3.0.0...v3.0.1) (2022-10-26)


### Bug Fixes

* **deps:** update dependency del to v7 ([#172](https://github.com/netlify/edge-bundler/issues/172)) ([6e12a4a](https://github.com/netlify/edge-bundler/commit/6e12a4ac87077e09a95dd92f20057d80eb33429a))
* run `config` export with `--allow-env` ([#174](https://github.com/netlify/edge-bundler/issues/174)) ([6020add](https://github.com/netlify/edge-bundler/commit/6020add051349ef086f1833ec2a7242c037bbb32))

## [3.0.0](https://github.com/netlify/edge-bundler/compare/v2.9.0...v3.0.0) (2022-10-24)


### ⚠ BREAKING CHANGES

* drop support for Node.js 12 and remove auto-labeling (#167)

### Bug Fixes

* drop support for Node.js 12 and remove auto-labeling ([#167](https://github.com/netlify/edge-bundler/issues/167)) ([53a6029](https://github.com/netlify/edge-bundler/commit/53a60290ac11308c640ac2e180c98b19a346a3e0))

## [2.9.0](https://github.com/netlify/edge-bundler/compare/v2.8.0...v2.9.0) (2022-10-20)


### Features

* add support for post-cache routes ([#165](https://github.com/netlify/edge-bundler/issues/165)) ([c7e530b](https://github.com/netlify/edge-bundler/commit/c7e530b910ba15e982fe5d8d1dd4324890687f24))


### Bug Fixes

* use import maps in config evaluation ([#166](https://github.com/netlify/edge-bundler/issues/166)) ([8e5ab76](https://github.com/netlify/edge-bundler/commit/8e5ab76ff01217068668e9c65d6cd9f6d2936029))

## [2.8.0](https://github.com/netlify/edge-bundler/compare/v2.7.0...v2.8.0) (2022-10-17)


### Features

* support JSX and TSX in edge functions ([#161](https://github.com/netlify/edge-bundler/issues/161)) ([f1a9abb](https://github.com/netlify/edge-bundler/commit/f1a9abbb156ce45f784d2ce4bf7af3dc42daf21c))


### Bug Fixes

* **deps:** update dependency semver to v7.3.8 ([#155](https://github.com/netlify/edge-bundler/issues/155)) ([74b6afe](https://github.com/netlify/edge-bundler/commit/74b6afeb6604cb39c7d3a6e19b36c77fced335e4))

## [2.7.0](https://github.com/netlify/edge-bundler/compare/v2.6.0...v2.7.0) (2022-10-07)


### Features

* vendor eszip Deno module ([#141](https://github.com/netlify/edge-bundler/issues/141)) ([cdec76c](https://github.com/netlify/edge-bundler/commit/cdec76c3faa65cfcbb8ea133fd7d3efc2fa8dd62))

## [2.6.0](https://github.com/netlify/edge-bundler/compare/v2.5.0...v2.6.0) (2022-10-03)


### Features

* Update bootstrap url to latest version ([#149](https://github.com/netlify/edge-bundler/issues/149)) ([04cce91](https://github.com/netlify/edge-bundler/commit/04cce91414af11aa7480096c3de56605ece305ab))

## [2.5.0](https://github.com/netlify/edge-bundler/compare/v2.4.0...v2.5.0) (2022-10-03)


### Features

* allow display name in manifest ([#140](https://github.com/netlify/edge-bundler/issues/140)) ([0fc04e9](https://github.com/netlify/edge-bundler/commit/0fc04e9dcd3fc2e41e15b1e178d2209d658e7dfc))

## [2.4.0](https://github.com/netlify/edge-bundler/compare/v2.3.1...v2.4.0) (2022-10-03)


### Features

* update bootstrap latest to use latest version of bootstrap ([#146](https://github.com/netlify/edge-bundler/issues/146)) ([9aef2f7](https://github.com/netlify/edge-bundler/commit/9aef2f7a1791d83617dddc6c6ff37b44b3e2ef78))

## [2.3.1](https://github.com/netlify/edge-bundler/compare/v2.3.0...v2.3.1) (2022-10-03)


### Bug Fixes

* use `allow-net` flag to run `config` function ([#144](https://github.com/netlify/edge-bundler/issues/144)) ([57d0edb](https://github.com/netlify/edge-bundler/commit/57d0edb52a63537b8dbdd0eaf50ef88689c6387f))

## [2.3.0](https://github.com/netlify/edge-bundler/compare/v2.2.0...v2.3.0) (2022-09-30)


### Features

* add support for `config` export ([#133](https://github.com/netlify/edge-bundler/issues/133)) ([adb4f82](https://github.com/netlify/edge-bundler/commit/adb4f829d57e9a7d39741444b7f214f96d739f2b))

## [2.2.0](https://github.com/netlify/edge-bundler/compare/v2.1.0...v2.2.0) (2022-09-20)


### Features

* add tests for `serve` functionality ([#116](https://github.com/netlify/edge-bundler/issues/116)) ([ed001bc](https://github.com/netlify/edge-bundler/commit/ed001bcc643f249976dcf8a1d8ff1bba14619f6c))


### Bug Fixes

* require version 1.22.0 of the Deno CLI ([#132](https://github.com/netlify/edge-bundler/issues/132)) ([8c15ca7](https://github.com/netlify/edge-bundler/commit/8c15ca72427e26d46b9c6c19de8429fda2dccc4c))

## [2.1.0](https://github.com/netlify/edge-bundler/compare/v2.0.5...v2.1.0) (2022-09-19)


### Features

* add `functions` level to `metadata` object ([#129](https://github.com/netlify/edge-bundler/issues/129)) ([45cf3b2](https://github.com/netlify/edge-bundler/commit/45cf3b2ee2b70c2e1a97f589e99ed1fdb4644312))
* export `metadata` object in local stage 2 ([#126](https://github.com/netlify/edge-bundler/issues/126)) ([ed7503a](https://github.com/netlify/edge-bundler/commit/ed7503a2a16540db9e8cc378c8e628f883d36077))
* export `metadata` object in stage 2 ([#122](https://github.com/netlify/edge-bundler/issues/122)) ([99214c7](https://github.com/netlify/edge-bundler/commit/99214c7e49d2819c19c3b324083640bd240b22d7))


### Bug Fixes

* run `deno` with `--no-config` ([#128](https://github.com/netlify/edge-bundler/issues/128)) ([c5ee57c](https://github.com/netlify/edge-bundler/commit/c5ee57c55dfffd85c28930937418aceaf0104ad5))

## [2.0.5](https://github.com/netlify/edge-bundler/compare/v2.0.4...v2.0.5) (2022-09-14)


### Bug Fixes

* convert file URL to path ([#123](https://github.com/netlify/edge-bundler/issues/123)) ([ff78c96](https://github.com/netlify/edge-bundler/commit/ff78c9637c3279d3a339abda82cc5a30ae3b452a))

## [2.0.4](https://github.com/netlify/edge-bundler/compare/v2.0.3...v2.0.4) (2022-09-14)


### Bug Fixes

* use right location for Deno bundler ([#120](https://github.com/netlify/edge-bundler/issues/120)) ([a8a9f5d](https://github.com/netlify/edge-bundler/commit/a8a9f5d213d45ab8200e08ee6b2159a8b2c2351f))

## [2.0.3](https://github.com/netlify/edge-bundler/compare/v2.0.2...v2.0.3) (2022-09-14)


### Bug Fixes

* fix `getPackageVersion` ([#118](https://github.com/netlify/edge-bundler/issues/118)) ([d57335a](https://github.com/netlify/edge-bundler/commit/d57335a1f91289bc4b18881b50f1fab705b68ae2))

## [2.0.2](https://github.com/netlify/edge-bundler/compare/v2.0.1...v2.0.2) (2022-09-14)


### Bug Fixes

* create shared directory ([#117](https://github.com/netlify/edge-bundler/issues/117)) ([9a21c18](https://github.com/netlify/edge-bundler/commit/9a21c1826395fe42e8e443931773a4c7f0b17108))
* **deps:** update dependency uuid to v9 ([#111](https://github.com/netlify/edge-bundler/issues/111)) ([0525b27](https://github.com/netlify/edge-bundler/commit/0525b27743f5203cd274890e02718a8eda0dd93f))

## [2.0.1](https://github.com/netlify/edge-bundler/compare/v2.0.0...v2.0.1) (2022-09-13)


### Bug Fixes

* move `stage2.ts` to `src` ([#113](https://github.com/netlify/edge-bundler/issues/113)) ([0d14125](https://github.com/netlify/edge-bundler/commit/0d141253bdda65ba9bc31f5452b4c0a915f14416))

## [2.0.0](https://github.com/netlify/edge-bundler/compare/v1.14.1...v2.0.0) (2022-09-13)


### ⚠ BREAKING CHANGES

* `importMaps` now expects a `baseURL` containing the URL of the import map file

### Features

* add support for import maps with ESZIP ([#109](https://github.com/netlify/edge-bundler/issues/109)) ([19031eb](https://github.com/netlify/edge-bundler/commit/19031eb4923fd37de0c004b67c542ea8b1aff374))

## [1.14.1](https://github.com/netlify/edge-bundler/compare/v1.14.0...v1.14.1) (2022-08-26)


### Bug Fixes

* fix deno download retry logic ([#104](https://github.com/netlify/edge-bundler/issues/104)) ([270290c](https://github.com/netlify/edge-bundler/commit/270290c9bd4ec1734522f24f3c17db93d83ecc48))

## [1.14.0](https://github.com/netlify/edge-bundler/compare/v1.13.0...v1.14.0) (2022-08-22)


### Features

* inline stage 2 ESZIP bundler ([#102](https://github.com/netlify/edge-bundler/issues/102)) ([5df5291](https://github.com/netlify/edge-bundler/commit/5df529197e7feea8b5fb80658f002ad267d74da3))

## [1.13.0](https://github.com/netlify/edge-bundler/compare/v1.12.1...v1.13.0) (2022-08-18)


### Features

* update edge-bundler-bootstrap ([#96](https://github.com/netlify/edge-bundler/issues/96)) ([5bc3973](https://github.com/netlify/edge-bundler/commit/5bc39734d63eed506c07fab83f821c526b06b61c))


### Bug Fixes

* implement retries for Deno CLI download and additional logging ([#100](https://github.com/netlify/edge-bundler/issues/100)) ([489cbd3](https://github.com/netlify/edge-bundler/commit/489cbd3fbc1cadaa0aa1da288204b6534705ed3a))

## [1.12.1](https://github.com/netlify/edge-bundler/compare/v1.12.0...v1.12.1) (2022-08-10)


### Bug Fixes

* ensure PATH is always set ([#93](https://github.com/netlify/edge-bundler/issues/93)) ([2f71c57](https://github.com/netlify/edge-bundler/commit/2f71c5752d7ef869d3bf106b78c26bebfd9e32b2))

## [1.12.0](https://github.com/netlify/edge-bundler/compare/v1.11.0...v1.12.0) (2022-08-09)


### Features

* update bootstrap url ([#84](https://github.com/netlify/edge-bundler/issues/84)) ([af95e7d](https://github.com/netlify/edge-bundler/commit/af95e7d55979984eccb15a5e1497ae738ad71a1c))

## [1.11.0](https://github.com/netlify/edge-bundler/compare/v1.10.0...v1.11.0) (2022-08-09)


### Features

* allow setting environment variables and disable extending in DenoServer ([#82](https://github.com/netlify/edge-bundler/issues/82)) ([3b9af3d](https://github.com/netlify/edge-bundler/commit/3b9af3dc0bf39a74adad1d96574aae8ba0adb2e8))

## [1.10.0](https://github.com/netlify/edge-bundler/compare/v1.9.0...v1.10.0) (2022-08-08)


### Features

* use default logger in DenoBridge ([#89](https://github.com/netlify/edge-bundler/issues/89)) ([50b91e7](https://github.com/netlify/edge-bundler/commit/50b91e7298f0a9fddff4bb9d662e3fa1b1fd81f9))

## [1.9.0](https://github.com/netlify/edge-bundler/compare/v1.8.0...v1.9.0) (2022-08-04)


### Features

* add support for system logger ([#85](https://github.com/netlify/edge-bundler/issues/85)) ([9188bd7](https://github.com/netlify/edge-bundler/commit/9188bd70887d0abb868cca03f18cdd538d8ba7a2))

## [1.8.0](https://github.com/netlify/edge-bundler/compare/v1.7.0...v1.8.0) (2022-07-29)


### Features

* add support for `denoDir` parameter ([#80](https://github.com/netlify/edge-bundler/issues/80)) ([b5dd4a7](https://github.com/netlify/edge-bundler/commit/b5dd4a71ccddefff5cf7c7d69ee71128f5d9e6ee))

## [1.7.0](https://github.com/netlify/edge-bundler/compare/v1.6.0...v1.7.0) (2022-07-22)


### Features

* accept `basePath` parameter ([#76](https://github.com/netlify/edge-bundler/issues/76)) ([a1c95cc](https://github.com/netlify/edge-bundler/commit/a1c95cc1e8013f9f37a11db40ed937e58897264f))

## [1.6.0](https://github.com/netlify/edge-bundler/compare/v1.5.0...v1.6.0) (2022-07-15)


### Features

* add support for import maps when bundling ESZIP ([#72](https://github.com/netlify/edge-bundler/issues/72)) ([47c618c](https://github.com/netlify/edge-bundler/commit/47c618cba7514224c777cfe4408f120721612adc))

## [1.5.0](https://github.com/netlify/edge-bundler/compare/v1.4.3...v1.5.0) (2022-07-01)


### Features

* refresh types on Deno CLI cache ([#66](https://github.com/netlify/edge-bundler/issues/66)) ([534ea80](https://github.com/netlify/edge-bundler/commit/534ea8022289d3ca4861931659bfa4f6d4a552ca))

## [1.4.3](https://github.com/netlify/edge-bundler/compare/v1.4.2...v1.4.3) (2022-06-30)


### Bug Fixes

* improve user/system error boundaries ([#63](https://github.com/netlify/edge-bundler/issues/63)) ([a7ac87a](https://github.com/netlify/edge-bundler/commit/a7ac87a4f29964097dd0489b0d5c636530d71fda))

## [1.4.2](https://github.com/netlify/edge-bundler/compare/v1.4.1...v1.4.2) (2022-06-30)


### Bug Fixes

* await lifecycle hooks as they might return promises ([#56](https://github.com/netlify/edge-bundler/issues/56)) ([01b53c6](https://github.com/netlify/edge-bundler/commit/01b53c600d26ae62bd996a3b707a3a0f6c668744))

## [1.4.1](https://github.com/netlify/edge-bundler/compare/v1.4.0...v1.4.1) (2022-06-22)


### Bug Fixes

* add error state to onAfterDownload ([#42](https://github.com/netlify/edge-bundler/issues/42)) ([2cb24ac](https://github.com/netlify/edge-bundler/commit/2cb24ac72568f119ac4b1497bd732d76a99905a0))

## [1.4.0](https://github.com/netlify/edge-bundler/compare/v1.3.0...v1.4.0) (2022-06-21)


### Features

* return generated manifest object ([#48](https://github.com/netlify/edge-bundler/issues/48)) ([a9eadcf](https://github.com/netlify/edge-bundler/commit/a9eadcf74b3baef606afb0ab43535fe4368d3b58))

## [1.3.0](https://github.com/netlify/edge-bundler/compare/v1.2.1...v1.3.0) (2022-06-21)


### Features

* remove feature flag eszip ([#50](https://github.com/netlify/edge-bundler/issues/50)) ([da6377b](https://github.com/netlify/edge-bundler/commit/da6377bd6b2ed57215c64f185526e8b881522b1b))

## [1.2.1](https://github.com/netlify/edge-bundler/compare/v1.2.0...v1.2.1) (2022-06-13)

- updated edge-functions-bootstrap version (https://github.com/netlify/edge-bundler/pull/43)

### Bug Fixes

* **deps:** update dependency del to v6.1.1 ([#38](https://github.com/netlify/edge-bundler/issues/38)) ([e16b8a3](https://github.com/netlify/edge-bundler/commit/e16b8a3320043a2693092b6917955ad0010dddb0))

### [1.2.0](https://github.com/netlify/edge-bundler/compare/v1.1.0...v1.2.0) (2022-05-25)


### Features

* support for Edge Functions debugging ([#31](https://github.com/netlify/edge-bundler/issues/31)) ([d69c79e](https://github.com/netlify/edge-bundler/commit/d69c79edb75f0bd1cf177c8c2e7fde0d20f923c2))


### Bug Fixes

* **deps:** update dependency del to v6.1.0 ([#35](https://github.com/netlify/edge-bundler/issues/35)) ([0c4ff08](https://github.com/netlify/edge-bundler/commit/0c4ff08cf5ccbe629e579ac00458db9227ef26f5))


### Miscellaneous Chores

* release 1.1.1 ([#33](https://github.com/netlify/edge-bundler/issues/33)) ([6c25ee7](https://github.com/netlify/edge-bundler/commit/6c25ee742f4f8993f0dd10418f555ce6cf63afc5))

## [1.1.0](https://github.com/netlify/edge-bundler/compare/v1.0.0...v1.1.0) (2022-05-05)


### Features

* add trailing slash to regular expressions ([#22](https://github.com/netlify/edge-bundler/issues/22)) ([ffc12a4](https://github.com/netlify/edge-bundler/commit/ffc12a4e9b909a1278bc04d5fd590eb8087cd04b))

## 1.0.0 (2022-05-03)


### Features

* add `debug` parameter to `serve` ([#8](https://github.com/netlify/edge-bundler/issues/8)) ([95beffe](https://github.com/netlify/edge-bundler/commit/95beffef2a8b2c5c6bb31b40db74f0e69eb8e506))
* add ability to restart isolate ([#20](https://github.com/netlify/edge-bundler/issues/20)) ([ec29efb](https://github.com/netlify/edge-bundler/commit/ec29efb47153ff4e4e8f5efc3d3b2afe8acc88db))
* add bundler ([#10](https://github.com/netlify/edge-bundler/issues/10)) ([0e367b6](https://github.com/netlify/edge-bundler/commit/0e367b6aaa9ed2fd59d5f4ef0155297a3e7e9a8c))
* add customErrorInfo property to user errors ([#25](https://github.com/netlify/edge-bundler/issues/25)) ([4a191df](https://github.com/netlify/edge-bundler/commit/4a191dfaf3ad1c38cbe7e4f123624ba88007ce9c))
* add feature flags and debug mode ([#21](https://github.com/netlify/edge-bundler/issues/21)) ([392b5fe](https://github.com/netlify/edge-bundler/commit/392b5fe1d84207820b1ec2b1240f9ff32fc5c5b7))
* add server ([36a89f5](https://github.com/netlify/edge-bundler/commit/36a89f55a3425701f537eb28e6985ea58daaa785))
* add support for multi-stage ESZIPs ([#19](https://github.com/netlify/edge-bundler/issues/19)) ([2d78f5b](https://github.com/netlify/edge-bundler/commit/2d78f5b64aa00bf968ed8ecb68163507162868f8))
* add support for user import maps ([#6](https://github.com/netlify/edge-bundler/issues/6)) ([9067956](https://github.com/netlify/edge-bundler/commit/9067956704b2c7a31368c8188b899a158878f3b8))
* allow certificate to be supplied to `serve` ([#7](https://github.com/netlify/edge-bundler/issues/7)) ([51eabf7](https://github.com/netlify/edge-bundler/commit/51eabf76b02231e1261f7360492c334b4422fefd))
* cache download Promise ([#23](https://github.com/netlify/edge-bundler/issues/23)) ([96fbb2a](https://github.com/netlify/edge-bundler/commit/96fbb2a8836117724feb7129728c3fc14a16bf66))
* download Deno CLI from Deno repository ([#17](https://github.com/netlify/edge-bundler/issues/17)) ([68c9d30](https://github.com/netlify/edge-bundler/commit/68c9d30df10bb28db66879c48b68228619b54d23))
* export function finder + `debug` property ([#16](https://github.com/netlify/edge-bundler/issues/16)) ([569399f](https://github.com/netlify/edge-bundler/commit/569399f5d2554789f1d4bf9aaf7ecc830df44cb6))
* expprt `DenoBridge` ([#15](https://github.com/netlify/edge-bundler/issues/15)) ([66a4f4f](https://github.com/netlify/edge-bundler/commit/66a4f4ffd4fd18838be53662642125458b21e421))
* gate ESZIP bundling with environment variable ([#3](https://github.com/netlify/edge-bundler/issues/3)) ([3556f60](https://github.com/netlify/edge-bundler/commit/3556f6092fe40c4f8fcf605304ca5dda13ffa765))
* generate ESZIP and JS bundles ([#1](https://github.com/netlify/edge-bundler/issues/1)) ([8aff828](https://github.com/netlify/edge-bundler/commit/8aff828f411cbe0671b373124581111ed89031e7))
* initial commit ([a031485](https://github.com/netlify/edge-bundler/commit/a031485a88957e95fbbadeade18e69b624c82cdb))
* load bootstrap from deploy URL ([#7](https://github.com/netlify/edge-bundler/issues/7)) ([01f1285](https://github.com/netlify/edge-bundler/commit/01f128583653439d5757e07eb9b463fbd4006c7a))
* pipe stdout ([b75374c](https://github.com/netlify/edge-bundler/commit/b75374ca28f2e7c72733a5df17d24231e3730f93))
* rename Edge Handlers to Edge Functions ([#9](https://github.com/netlify/edge-bundler/issues/9)) ([a3906d4](https://github.com/netlify/edge-bundler/commit/a3906d4ee5451b47090a9b85b8d6850e227054f7))
* rename package ([d60c568](https://github.com/netlify/edge-bundler/commit/d60c568713de4b0554582bf76014978d8a60a5ec))
* update bootstrap layer ([#18](https://github.com/netlify/edge-bundler/issues/18)) ([d9ce983](https://github.com/netlify/edge-bundler/commit/d9ce98366e30f8d3c4356267139a0190d504a4ea))
* update bootstrap layer to 6256b369f54728000a74a8d5 ([#22](https://github.com/netlify/edge-bundler/issues/22)) ([e243837](https://github.com/netlify/edge-bundler/commit/e243837a4a397dbb4ed6cf5e7bb4639c2b991fa3))
* update bootstrap to 6270f39aacac8b000a2f84f4 ([#21](https://github.com/netlify/edge-bundler/issues/21)) ([ff702bf](https://github.com/netlify/edge-bundler/commit/ff702bff5d5cab278f970a1e04494349696b5dc6))
* upgrade bootstrap to `625844cdcdd28b0008829757` ([#26](https://github.com/netlify/edge-bundler/issues/26)) ([9fdc1f8](https://github.com/netlify/edge-bundler/commit/9fdc1f89ef92f3ae855c8d1bcb7fb81abc61a203))
* upgrade bootstrap to `625d32be1b90870009edfc99` ([#27](https://github.com/netlify/edge-bundler/issues/27)) ([648f99b](https://github.com/netlify/edge-bundler/commit/648f99b47f93f9b77dd862b8b7fa467dcf513136))
* upgrade Deno to 1.20.3 ([#14](https://github.com/netlify/edge-bundler/issues/14)) ([54de383](https://github.com/netlify/edge-bundler/commit/54de38341cad18ac094a42e70632c6516968f3ca))
* use `del` package ([#10](https://github.com/netlify/edge-bundler/issues/10)) ([ff68b19](https://github.com/netlify/edge-bundler/commit/ff68b19f589435de1d040a87689a7822ba3f6372))
* use bootstrap layer ([fb6e1be](https://github.com/netlify/edge-bundler/commit/fb6e1be8fc5c740e4aba4846779ea0d324a3f139))
* use import maps for internal Netlify identifier ([#5](https://github.com/netlify/edge-bundler/issues/5)) ([c5fa05e](https://github.com/netlify/edge-bundler/commit/c5fa05eb8797d7fcef7d33a111a0eb3b9e8ab6a7))
* use new manifest format ([#11](https://github.com/netlify/edge-bundler/issues/11)) ([7bee912](https://github.com/netlify/edge-bundler/commit/7bee91209401a6a5d8c6628996c29329ba9b9674))


### Bug Fixes

* avoid clearing screen when starting server ([015b3fd](https://github.com/netlify/edge-bundler/commit/015b3fdad1a6408b57b35e3ce62ee20690d635e5))
* **deps:** update dependency semver to v7.3.7 ([#9](https://github.com/netlify/edge-bundler/issues/9)) ([3ba4482](https://github.com/netlify/edge-bundler/commit/3ba44826c20878e6ca4a4db73996d80d749a03fb))
* fix import ([81adcae](https://github.com/netlify/edge-bundler/commit/81adcae95b58462f13b7d1b1ba6198262c58ff07))
* generate hash of final bundle file ([#4](https://github.com/netlify/edge-bundler/issues/4)) ([d27184a](https://github.com/netlify/edge-bundler/commit/d27184ab578736823010fc1740dcfb78a1196bf9))
* publish `deno` directory ([#24](https://github.com/netlify/edge-bundler/issues/24)) ([86b9176](https://github.com/netlify/edge-bundler/commit/86b91769589425acd087da0b7b04ada524763402))
* serialise RegExp ([5546370](https://github.com/netlify/edge-bundler/commit/5546370db2138109973ac5b3437083a2a38e5539))
* use absolute file URLs in entry point file ([#12](https://github.com/netlify/edge-bundler/issues/12)) ([e4bcfb0](https://github.com/netlify/edge-bundler/commit/e4bcfb0dfaab65b4265fb63e9c360b8d0ecd9faf))
* use declaration order when generating manifest ([#2](https://github.com/netlify/edge-bundler/issues/2)) ([f3b6405](https://github.com/netlify/edge-bundler/commit/f3b640584d1e0d8b1f27f42a3b53b322f179b023))
