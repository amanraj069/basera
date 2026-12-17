import {
  countNights,
  hasContactLeft,
  istDate,
  listShelterIds,
  rawKey,
  redactDetailPage,
  redactIndexPage,
  shelterCode,
} from "./freeze-harvest";

// Shaped like the board's pages. All names and numbers here are made up.
const detail = `
<script>var lng = 28.6708578; var lat = 77.300312;</script>
<tr><td valign="bottom" align="center" title="Night  27"><span>27</span></td>
<td valign="bottom" align="center" title="Night  30"><span>30</span></td>
<td valign="bottom" align="center" title="Day  15"><span>15</span></td></tr>
<table id="tbns">
<tr class="evn">
  <td> NS Code </td>
  <td>050&nbsp; </td>
</tr>
<tr class="evn">
  <td> Capacity </td>
  <td>110&nbsp; </td>
</tr>
<tr class="odd">
  <td> Division Person </td>
  <td>Sh. Test Person&nbsp; </td>
</tr>
<tr class="evn">
  <td> Agency Name </td>
  <td>Test Welfare Society&nbsp; </td>
</tr>
<tr class="evn">
  <td> Agency Contact No. </td>
  <td>9000000001&nbsp; </td>
</tr>
<tr class="odd">
  <td> Agency Email ID </td>
  <td>someone@example.org&nbsp; </td>
</tr>
<tr class="evn">
  <td> Caretaker </td>
  <td>Test Caretaker&nbsp; </td>
</tr>
<tr class="odd">
  <td> Caretaker Mobile No. </td>
  <td>+91 8000000002&nbsp; </td>
</tr>
</table>`;

const index = `
<a href="ns-detail.php?nsid=50" target="_blank">View more details</a>
<a href="ns-detail.php?nsid=7">x</a><a href="ns-detail.php?nsid=50">dup</a>
<table width="100%" border="1" cellpadding="0" cellspacing="0">
<tr><th>&nbsp;</th><th>Name</th><th>Contact Person</th><th>Contact No.</th></tr>
<tr><td>HRC</td><td>Test Welfare Society</td><td>Sh. Test Person</td><td>9000000003</td></tr>
</table><td>110</td><td><span title="Reported On 17/12/2026">27</span></td>`;

describe("detail page redaction", () => {
  const out = redactDetailPage(detail);

  it("removes person names, phones and emails", () => {
    expect(out).not.toContain("Test Person");
    expect(out).not.toContain("Test Caretaker");
    expect(out).not.toContain("9000000001");
    expect(out).not.toContain("8000000002");
    expect(out).not.toContain("someone@example.org");
    expect(hasContactLeft(out)).toBe(false);
  });

  it("keeps shelter facts and coordinates", () => {
    expect(out).toContain("Test Welfare Society");
    expect(out).toContain("110&nbsp;");
    expect(out).toContain("28.6708578");
    expect(shelterCode(out)).toBe("050");
  });

  it("counts nightly rows and ignores day rows", () => {
    expect(countNights(out)).toBe(2);
  });
});

describe("index page redaction", () => {
  const out = redactIndexPage(index);

  it("drops the contact popup table but keeps counts", () => {
    expect(out).not.toContain("Test Person");
    expect(out).not.toContain("9000000003");
    expect(out).toContain("<td>110</td>");
    expect(hasContactLeft(out)).toBe(false);
  });

  it("lists each shelter id once, sorted", () => {
    expect(listShelterIds(index)).toEqual([7, 50]);
  });
});

describe("keys and dates", () => {
  it("uses the India date, not UTC", () => {
    expect(istDate(new Date("2026-12-16T19:00:00Z"))).toBe("2026-12-17");
    expect(istDate(new Date("2026-12-16T18:00:00Z"))).toBe("2026-12-16");
  });

  it("builds the raw key", () => {
    expect(rawKey("2026-12-17", "ns-50.html")).toBe("raw/delhishelterboard/2026-12-17/ns-50.html");
  });
});
