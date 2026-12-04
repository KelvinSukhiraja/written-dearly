const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const git = (...args) => execFileSync('git',args,{encoding:'utf8'}).trim();
if (git('diff','--cached','--name-only')) throw Error('Index must be empty before scoped staging.');
const editorPath = 'src/components/dashboard/invitation-editor.tsx';
const working = fs.readFileSync(editorPath,'utf8');
let editor = execFileSync('git',['show',`HEAD:${editorPath}`],{encoding:'utf8'});
const cardStart = working.indexOf('              <div className="rounded-lg border border-border p-4 space-y-3">');
const cardEnd = working.indexOf('              <div className="form-grid">',cardStart);
if(cardStart < 0 || cardEnd < 0) throw Error('Event card not found.');
function replaceOnce(before,after){
  if(editor.split(before).length!==2)throw Error('Release edit anchor is not unique: '+before);
  editor=editor.replace(before,after);
}
replaceOnce('  initialTab = 0,\n','  initialTab = 0,\n  eventSetupReady = false,\n');
replaceOnce('  initialTab?: number;\n','  initialTab?: number;\n  eventSetupReady?: boolean;\n');
replaceOnce('              <h2>Wedding events</h2>\n','              <h2>Wedding events</h2>\n'+working.slice(cardStart,cardEnd));
fs.writeFileSync('design-review/coastal-content/release-editor.tsx',editor);
const paths = [
  'src/app/dashboard/actions.ts','src/app/dashboard/guest-actions.ts',
  'src/app/dashboard/guests/page.tsx','src/app/dashboard/invitation/page.tsx',
  'src/app/i/[slug]/actions.ts','src/components/dashboard/guest-form.tsx',
  'src/components/dashboard/guests-table.tsx','src/components/templates/classic-rsvp.tsx',
  'src/components/templates/classic.css','src/components/templates/classic.tsx',
  'src/components/templates/coastal.css','src/components/templates/coastal.tsx',
  'src/lib/invitations/theme.ts','src/lib/supabase/types.ts',
  'src/lib/invitations/event-rsvp.ts','src/lib/invitations/event-rsvp-setup.ts',
  'scripts/verify-event-rsvp-db.mjs','scripts/verify-event-rsvp-actions.mjs',
  'scripts/verify-event-rsvp-owner.mjs','supabase/proposals/event-rsvp.sql',
  'docs/event-rsvp-2026-10-23.md',
];
git('add','--',...paths);
const hash = git('hash-object','-w','design-review/coastal-content/release-editor.tsx');
git('update-index','--cacheinfo',`100644,${hash},${editorPath}`);
console.log(git('diff','--cached','--stat'));
if(git('show',`:${editorPath}`).includes('GalleryUpload'))throw Error('Unrelated gallery work entered release.');
console.log('Scoped release staged; working-tree editor and unrelated changes are preserved.');
