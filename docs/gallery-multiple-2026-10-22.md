# Gallery multiple-photo upload — 22 October 2026

Owner request: select and add several gallery pictures at once.

## Behavior

The gallery includes a labelled multiple-file picker above the existing photo cards. Files are processed sequentially in selection order to limit image-decoding memory. Each successful image is appended using current React state. Existing captions, photo order and single-photo replacement remain available after the batch completes.

The existing 30-photo limit includes empty photo slots. Selecting more files than available slots rejects the entire selection before upload, with an explicit message. Each image retains JPG/PNG/WebP, 6 MB and minimum 300 × 300 validation and the existing resizing/storage path. Failed files show their own errors; later files still upload. Users can select failed files again without re-uploading successes. Uploaded photos remain draft changes until Save invitation.

Save, editor tab changes and gallery editing are disabled during uploads. Closing the page while uploading triggers the unsaved-work warning. No schema, policies, bucket configuration, delivery infrastructure or live invitation data changes.

## Verification

TypeScript passes. Targeted ESLint passes with two existing image warnings. Browser verification uses fictional local editor data and intercepted storage requests; real hosted upload and authenticated save are not exercised. See design-review/gallery-multiple/verify.cjs and screenshots.

Implementation is local and has not been deployed.

## Completion — 23 October 2026

Edge browser checks passed multiple selection, partial storage failure, successful retry, invalid-file rejection, capacity rejection without uploads, disabled tab controls during upload, and 1440px/390px horizontal overflow checks. Mobile screenshot inspected. Storage responses were simulated, so hosted upload and authenticated persistence remain untested. No deployment performed.
