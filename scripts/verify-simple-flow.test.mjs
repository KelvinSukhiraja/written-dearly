import { guestSegment, linkCode, linkName } from "../src/lib/guests/link.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { guestSummary } from "../src/lib/guests/summary.ts";
import {
  whatsappPhone,
  whatsappUrl,
  invitationLink,
  publicShareOrigin,
} from "../src/lib/guests/whatsapp.ts";
import { parseGuestCsv, spreadsheetPhone } from "../src/lib/guests/csv.ts";
import { normalizeGuestPhone } from "../src/lib/guests/contact.ts";

test("saving and WhatsApp sharing agree on formatted and malformed numbers", () => {
  for (const input of ["081234567890", "1------", "+12345678901234567890", "+62 812-3456-7890", "0044 (7700) 900123"]) {
    const saved = normalizeGuestPhone(input);
    assert.equal(saved?.slice(1) ?? null, whatsappPhone(input));
    if (saved) assert.match(saved, /^\+[1-9]\d{6,14}$/);
  }
});

test("CSV requires a usable phone and reports the invalid row before importing", () => {
  assert.throws(() => parseGuestCsv("name,side\nAlex,bride"), /phone columns/);
  assert.throws(() => parseGuestCsv("name,side,phone\nAlex,bride,\nJamie,groom,+447700900123"), /Row 2/);
  assert.throws(() => parseGuestCsv("name,side,phone\nAlex,bride,1------"), /Row 2/);
  assert.throws(() => parseGuestCsv("name,side,phone,email\nAlex,bride,+447700900123,wrong"), /email/);
});

test("companion allocations and partial arrivals use people, not invitations", () => {
  const totals = guestSummary([
    {
      invited_count: 3,
      rsvp_status: "attending",
      rsvp_attending_count: 3,
      checked_in_count: 1,
    },
    { invited_count: 2, rsvp_status: "pending", checked_in_count: 0 },
    {
      invited_count: 4,
      rsvp_status: "declined",
      rsvp_attending_count: 0,
      checked_in_count: 0,
    },
  ]);
  assert.deepEqual(totals, {
    reserved: 9,
    confirmed: 3,
    arrived: 1,
    remaining: 2,
    pending: 1,
  });
});

test("walk-ins and extra arrivals do not hide confirmed people still expected in another party", () => {
  const totals = guestSummary([
    {
      invited_count: 4,
      rsvp_status: "attending",
      rsvp_attending_count: 2,
      checked_in_count: 4,
    },
    {
      invited_count: 3,
      rsvp_status: "attending",
      rsvp_attending_count: 3,
      checked_in_count: 0,
    },
    { invited_count: 1, rsvp_status: "pending", checked_in_count: 1 },
  ]);
  assert.equal(totals.remaining, 3);
  assert.equal(totals.arrived, 5);
});

test("international phones are normalized without guessing a local country code", () => {
  assert.equal(whatsappPhone("+62 812-3456-7890"), "6281234567890");
  assert.equal(whatsappPhone("0044 (7700) 900123"), "447700900123");
  for (const phone of [
    "081234567890",
    "+62 812 x99",
    "",
    null,
    "+0123456789",
    "+1234567890123456",
  ])
    assert.equal(whatsappPhone(phone), null);
});

test("personal link and WhatsApp message survive names, newlines and query characters", () => {
  const link = invitationLink(
    "https://wedding.example",
    "alex-jamie",
    { name: "Alex", public_token: "a".repeat(64) },
    true,
  );
  const guest = { name: "Tan & Family", public_token: "a".repeat(64), link_code: "k7m4q2xp9r" };
  assert.equal(invitationLink("https://wedding.example", "alex-jamie", guest), "https://wedding.example/i/alex-jamie/tan-family-k7m4q2xp9r");
  assert.equal(invitationLink("https://wedding.example", "alex-jamie", guest, true), "https://wedding.example/i/alex-jamie/tan-family-k7m4q2xp9r#reception-pass");
  const parsed = new URL(link);
  assert.equal(parsed.searchParams.get("guest"), "a".repeat(64));
  assert.equal(parsed.hash, "#reception-pass");
  const text = "Hi Alex & Jamie!\nYour +2 invitation: " + link;
  const chat = new URL(whatsappUrl("+6281234567890", text));
  assert.equal(chat.hostname, "wa.me");
  assert.equal(chat.searchParams.get("text"), text);
});

test("local and insecure invitations cannot be shared as production links", () => {
  for (const origin of [
    "http://localhost:3000",
    "https://localhost",
    "https://127.0.0.1",
    "https://192.168.1.2",
    "https://10.0.0.4",
    "https://172.16.0.2",
    "https://[::1]",
    "http://wedding.example",
  ])
    assert.equal(publicShareOrigin(origin), false);
  assert.equal(publicShareOrigin("https://wedding.example"), true);
});

test("CSV import preserves WhatsApp numbers and total reserved places", () => {
  const [guest] = parseGuestCsv(
    'name,side,phone,email,invited_count\n"Alex, Morgan",bride,+6281234567890,alex@example.invalid,3',
  );
  assert.equal(guest.name, "Alex, Morgan");
  assert.equal(guest.phone, "+6281234567890");
  assert.equal(guest.email, "alex@example.invalid");
  assert.equal(guest.invited_count, 3);
  assert.throws(() => parseGuestCsv("name,side,invited_count\nAlex,bride,2.5"));
});

test("CSV import reads a guest invited by both, however it is typed", () => {
  const sides = ["both", "Bride & Groom", "bride and groom", "Groom/Bride", "GROOM"];
  const guests = parseGuestCsv("name,side,phone\n" + sides.map((side, i) => `Guest ${i},${side},+44770090012${i}`).join("\n"));
  assert.deepEqual(guests.map((g) => g.side), ["both", "both", "both", "both", "groom"]);
  assert.throws(() => parseGuestCsv("name,side,phone\nAlex,friend,+447700900123"), /side .* row 2/);
});

test("CSV import reads Excel's semicolon files and numbers without their +62", () => {
  const guests = parseGuestCsv(
    "name;side;phone;email;group;invited_count\r\n" +
      "Sample Family;bride;+62 815-0000-000;;Family;4\r\n" +
      "Another Family;bride;81200000000;;Family;2\r\n" +
      "\"Third; Family\";groom;081200000001;;;1\r\n",
  );
  assert.deepEqual(
    guests.map((g) => [g.name, g.phone, g.group, g.invited_count]),
    [
      ["Sample Family", "+628150000000", "Family", 4],
      ["Another Family", "+6281200000000", "Family", 2],
      ["Third; Family", "+6281200000001", "", 1],
    ],
  );
  assert.equal(parseGuestCsv("name\tside\tphone\nAlex\tbride\t+447700900123")[0].phone, "+447700900123");
  assert.equal(spreadsheetPhone("6281200000000"), "+6281200000000");
  assert.equal(spreadsheetPhone("6591234567"), "6591234567");
  assert.equal(spreadsheetPhone("+65 9123 4567"), "+65 9123 4567");
});

test("short guest links show the name, but only the code opens them", () => {
  assert.equal(linkName("The O’Brien & Sofía Family"), "the-obrien-sofia-family");
  assert.equal(linkName("王小明"), "");
  assert.ok(linkName("Bapak Dr. Haji Muhammad Abdurrahman Wahid and family").length <= 32);
  assert.equal(guestSegment("王小明", "k7m4q2xp9r"), "k7m4q2xp9r");
  assert.equal(linkCode(guestSegment("Tan Family", "k7m4q2xp9r")), "k7m4q2xp9r");
  assert.equal(linkCode("Another-Name-K7M4Q2XP9R"), "k7m4q2xp9r");
  for (const wrong of ["tan-family", "tan-family-k7m4q2xp", "tan-familyk7m4q2xp9r", "tan-family-k7m4q2xp9r-", "tan-family-k7m4q2xp90", ""])
    assert.equal(linkCode(wrong), null, wrong);
});
