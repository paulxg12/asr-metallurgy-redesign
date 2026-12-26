#!/usr/bin/env python3
"""Builds the static site into ./site. Run: python3 build.py"""
from html import escape
from pathlib import Path

OUT = Path(__file__).parent / "site"

# Images are served from the current Wix CDN. Copy them into site/ before going live.
CDN = "https://static.wixstatic.com/media/"


def img(media_id, w, h):
    return f"{CDN}{media_id}/v1/fill/w_{w},h_{h},al_c,q_85/{media_id}"


LOGO = img("0fd4d8_e1d56005de6d4eb0b5a63cbcd95b581a~mv2.png", 96, 72)
EMAIL = "bidhan@asrmetallurgy.co.in"
PHONES = [("+91 80927 14428", "+918092714428"), ("+91 76460 79263", "+917646079263"), ("+91 657 222 0609", "+916572220609")]
ADDRESS = "E-30, East Layout, Kutadih, Sonari, Jamshedpur 831011, Jharkhand"

# (name, standards, note)
TESTS = {
    "Chemical analysis": [
        ("Low carbon and low alloy steel", "IS 8811:2018, ASTM E415:2021", "OES elemental composition"),
        ("Cast iron composition", "ASTM E1999:2018", ""),
        ("Tool steel analysis", "JIS G1253:2013", ""),
        ("Stainless steel composition", "IS 9879:1998", ""),
        ("Aluminium alloy composition", "IS 11035:2014, ASTM E1251:2017", ""),
    ],
    "Mechanical": [
        ("Tensile test, incl. 0.2% proof stress", "IS 1608 (Part 1):2022, ASTM E8/E8M-21", "UTM up to 600 kN"),
        ("Tensile test for wires", "IS 1608 (Part 1):2022, ASTM E8/E8M-21", ""),
        ("Bend test (root, face, side)", "IS 1599:2019, ASTM A370:2021", ""),
        ("Bend and re-bend, TMT bars", "IS 1786", ""),
        ("Charpy impact test", "IS 1757 (Part 1):2020, ASTM A370:2020", "Ambient to −40 °C"),
        ("Compression test", "IS 7906 (Part 5)", ""),
        ("Load test", "", "Components and assemblies"),
        ("Proof load test, fasteners", "IS 1367 (Part 3):2017, IS 1367 (Part 6):2018", "Nuts and bolts"),
        ("Flattening test, tubes", "IS 2328:2018", ""),
        ("Drift expansion test, tubes", "IS 2335:2005", ""),
        ("Hardness: Rockwell, Brinell, Vickers, micro-Vickers", "", ""),
        ("Weld procedure qualification (WPS / WPQR)", "ISO 4136:2012, ISO 15614, ASME Sec IX:2021, API 1104, AWS D1.1", "Tensile, bend, macro, impact"),
    ],
    "Metallography": [
        ("Microstructure analysis", "ASM Handbook Vol. 9, ISO 17639", "Image analysis up to 800×"),
        ("Grain size measurement", "IS 4748:2021, ASTM E112-13", ""),
        ("Non-metallic inclusion rating", "IS 4163:2021, ASTM E45-18a", ""),
        ("Nodularity, ductile iron", "IS 7754:1975, ASTM A247:2019", ""),
        ("Graphite flake analysis, grey iron", "IS 7754:1975, ASTM A247:2019", ""),
        ("Phase volume fraction", "ASTM E562:2003", ""),
        ("Effective and total case depth", "IS 6416:2018", ""),
        ("Decarburisation depth", "IS 6396:2008, ASTM E1077:2014", ""),
        ("Coating thickness", "IS 3203:1987, ASTM B487:2020", ""),
        ("Macroetching", "IS 13015:1991, IS 3600, ASTM E340:2021", "Weld penetration, grain flow"),
    ],
    "Corrosion": [
        ("Salt spray test", "ASTM B117", "270 litre chamber"),
        ("Zinc coating test", "IS 277, IS 6745", "Galvanised products"),
        ("Intergranular corrosion (IGC)", "ASTM A262 Practice A and E", "Austenitic stainless steel"),
    ],
    "Non-destructive (NDT)": [
        ("Radiography testing (RT)", "ISO 17636-1, ASME Sec V Art. 2, ASTM E94, E1030, E1032, IS 1182, IS 2595, IS 4853", "Ir-192 gamma ray; 250 and 300 kV X-ray"),
        ("Ultrasonic testing (UT)", "EN 10160, EN 10228-3 and -4, EN 17640, EN 12680-1, ASTM A388, A435, A577, A578, A609, E164, E213, E273, E797, IS 7666, IS 11630, IS 3664, IS 7343, IS 8791, IS 6394, IS 4225, IS 4260", "5 mm to 5000 mm in steel; thickness gauging"),
        ("Phased array ultrasonic testing (PAUT)", "", "Olympus MX-2"),
        ("Magnetic particle testing (MT)", "EN 1369, ISO 17638, EN 10228-1, ASTM E709, A275, IS 7743, IS 5334, IS 3703, IS 6752", "Dry, wet, visible, fluorescent"),
        ("Liquid penetrant testing (PT)", "ISO 3452-1, EN 10228-2, ASTM E165, E1220, E1417, IS 3658", ""),
        ("Eddy current testing (ECT)", "EN 10246-3", "Tubes and bars"),
        ("Visual examination (VT)", "ISO 17637", ""),
        ("Positive material identification (PMI)", "", "XRF, under 30 s per sample, lab or site"),
        ("Post-weld heat treatment (PWHT)", "", "Stress relieving with recorded temperatures"),
    ],
    "Third-party inspection": [
        ("Mechanical and metallurgical inspection", "", "At your site or in our laboratory"),
        ("Welding procedure and welder qualification", "ASME Sec IX, ISO 15614, API 1104, AWS D1.1", "WPS, WPQR, EQT"),
        ("Pipeline, boiler and pressure vessel NDT", "", "RT, UT, MT, PT, VT, PWHT"),
        ("Cold rolled, CRCA and galvanised coil and sheet", "", "Dimensions, marking, packing, reports"),
    ],
}

NAV = [("tests.html", "Tests and standards"), ("training.html", "NDT training"), ("company.html", "Company"), ("contact.html", "Contact")]


def page(filename, title, desc, body, extra=""):
    nav = "".join(
        f'<a href="{h}"{" aria-current=page" if h == filename else ""}>{t}</a>' for h, t in NAV
    )
    phones = "".join(f'<a href="tel:{t}">{d}</a>' for d, t in PHONES)
    html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>{escape(title)}</title>
<meta name="description" content="{escape(desc)}">
<link rel="icon" href="{LOGO}">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400..600&display=swap">
<link rel="stylesheet" href="style.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <div class="wrap">
    <a class="brand" href="index.html"><img src="{LOGO}" alt="" width="48" height="36">ASR Metallurgy</a>
    <button class="menu" aria-expanded="false" aria-controls="nav">Menu</button>
    <nav id="nav" aria-label="Main">{nav}<a class="btn" href="contact.html">Request a quote<span id="count" hidden></span></a></nav>
  </div>
</header>
<main id="main">
{body}
</main>
<footer>
  <div class="wrap close"><h2>Discuss your testing requirement</h2><a class="btn light" href="contact.html">Request a quote</a></div>
  <div class="wrap cols">
    <div><strong>ASR Metallurgy Private Limited</strong><p>NABL-accredited metallurgical testing laboratory, ISO/IEC 17025:2017.</p></div>
    <div><strong>Visit</strong><p>{ADDRESS}<br>Monday to Saturday, 9 am to 7 pm</p></div>
    <div class="links"><strong>Talk to us</strong>{phones}<a href="mailto:{EMAIL}">{EMAIL}</a></div>
    <div class="links"><strong>Elsewhere</strong>
      <a href="http://www.asrmetallurgy.xyz/">Client login</a>
      <a href="https://in.linkedin.com/company/asr-metallurgy-private-limted">LinkedIn</a>
      <a href="https://www.youtube.com/@metalasr">YouTube</a>
      <a href="https://www.facebook.com/p/ASR-Metallurgy-Pvt-Ltd-100083829030527/">Facebook</a></div>
  </div>
  <div class="wrap legal">Unofficial design concept, not the company's website. The official site is <a href="https://www.asrmetallurgy.in/">asrmetallurgy.in</a>.</div>
</footer>
<script src="app.js"></script>{extra}
</body>
</html>
"""
    (OUT / filename).write_text(html)


def row(group, name, std, note):
    return (
        f'<li data-search="{escape(" ".join((group, name, std, note)).lower())}">'
        f'<div><h3>{escape(name)}</h3>{f"<p>{escape(note)}</p>" if note else ""}</div>'
        f'<p class="std">{escape(std) if std else "Ask for the applicable standard"}</p>'
        f'<button class="add" data-test="{escape(name)}" aria-pressed="false">Add to quote</button></li>'
    )


def test_rows():
    return "".join(
        f'<section class="group" data-group="{escape(g)}"><h2>{escape(g)}</h2><ul class="rows">{"".join(row(g, *r) for r in rows)}</ul></section>'
        for g, rows in TESTS.items()
    )


ALL_ROWS = "".join(row(g, *r) for g, rows in TESTS.items() for r in rows)

home = f"""
<div class="track"><section id="rig" class="dark" aria-label="Tensile test, driven by scrolling">
  <div class="wrap"><h1>Tested to the breaking point</h1></div>
  <canvas aria-hidden="true"></canvas>
  <div class="wrap bench">
    <div>
      <p class="lead">ASR Metallurgy is a NABL-accredited laboratory in Jamshedpur, providing metal testing, inspection and NDT training to industry across India.</p>
      <div><a class="btn light" href="contact.html">Request a quote</a><a class="btn line" href="tests.html">Tests and standards</a></div>
    </div>
    <div class="panel">
      <div class="plot" aria-hidden="true"><svg viewBox="0 0 400 160" preserveAspectRatio="none"><path class="trace" d="M0 160"/></svg><i class="dot"></i></div>
      <div class="read"><p><b data-out="stress">0</b><span data-label="stress">MPa stress</span></p><p><b data-out="strain">0</b>% elongation</p></div>
      <fieldset class="metals"><legend class="sr">Specimen material</legend>
        <label><input type="radio" name="metal" value="mild" checked>Mild steel</label>
        <label><input type="radio" name="metal" value="stainless">Stainless 304</label>
        <label><input type="radio" name="metal" value="aluminium">Aluminium 6061</label>
        <label><input type="radio" name="metal" value="iron">Grey cast iron</label></fieldset>
      <p class="note"><span id="verdict" role="status">Scroll to apply load.</span>Simulation using typical values.</p>
    </div>
  </div>
</section></div>

<dl class="wrap facts">
  <div><dt>Accreditation</dt><dd>NABL, ISO/IEC 17025:2017</dd></div>
  <div><dt>Established</dt><dd>2018</dd></div>
  <div><dt>Industrial clients</dt><dd>600+</dd></div>
  <div><dt>Tests completed</dt><dd>1 million+</dd></div>
</dl>

<section class="band wrap intro">
  <h2>Every answer is inside the metal. We go in and get it.</h2><p class="lead">Structure, alloy and hidden flaws, examined in one accredited laboratory, from raw material to finished component.</p>
</section>

<section class="story dark" id="micro"><div class="stage">
  <canvas aria-hidden="true"></canvas>
  <div class="wrap over">
    <div class="tell"><h2>Metallography</h2><p>Polished, etched and examined at up to 800×. Grain size, inclusions, phases and case depth show how the metal was made and how it will behave.</p>
      <p class="go"><a href="tests.html?group=Metallography">Metallography tests</a><a href="tests.html?group=Corrosion">Corrosion tests</a></p></div>
    <div class="meter"><p><b data-o="mag">100×</b><span data-o="see">Polished surface</span></p><p class="note">Illustration</p></div>
  </div>
</div></section>

<section class="story" id="pmi"><div class="stage wrap">
  <div class="tell"><h2>Positive material identification</h2><p>XRF alloy verification in under 30 seconds per sample, in the laboratory or on site, without damage to the part.</p>
    <p class="go"><a href="tests.html?q=PMI">View PMI</a><a href="tests.html?group=Chemical analysis">Chemical analysis</a></p></div>
  <div class="scene" aria-hidden="true"><canvas></canvas><img class="gun" src="{CDN}0fd4d8_a6b997f796f34d9a8b0823e9768ac73f~mv2.webp" width="600" height="800" alt=""></div>
  <div class="reading">
    <ol class="tubes"><li><button type="button">Tube 1<span>316L</span></button></li><li><button type="button">Tube 2<span>316L</span></button></li><li><button type="button">Tube 3<span>304</span></button></li></ol>
    <p class="grade"><b data-o="grade">All three are marked 316L</b><span><span data-o="sec">0</span> s</span></p>
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path class="ref" d="M0 40"/><path class="bars" d="M0 40"/></svg>
    <dl><div><dt>Cr</dt><dd data-o="Cr">0.0</dd></div><div><dt>Mn</dt><dd data-o="Mn">0.0</dd></div><div><dt>Fe</dt><dd data-o="Fe">0.0</dd></div><div><dt>Ni</dt><dd data-o="Ni">0.0</dd></div><div class="key"><dt>Mo</dt><dd data-o="Mo">0.0</dd></div></dl>
    <p class="note">Percent by weight. The dashed line is the 316L reference. Simulation using typical values.</p>
  </div>
</div></section>

<section class="story dark" id="weld"><div class="stage">
  <div class="wrap head">
    <div class="tell"><h2>Non-destructive testing and inspection</h2><p>Ultrasonics, radiography, magnetic particle, penetrant and eddy current testing find what the surface hides. Third-party inspection at your site.</p>
      <p class="go"><a href="tests.html?group=Non-destructive (NDT)">NDT methods</a><a href="tests.html?group=Third-party inspection">Third-party inspection</a></p></div>
    <div class="reading">
      <ol class="methods">
        <li><button type="button"><b>Visual</b><span>Weld looks sound</span></button></li>
        <li><button type="button"><b>Penetrant</b><span>Surface crack</span></button></li>
        <li><button type="button"><b>Magnetic particle</b><span>Second crack, below the surface</span></button></li>
        <li><button type="button"><b>Ultrasonic</b><span>Lack of fusion inside the weld</span></button></li>
        <li><button type="button"><b>Radiography</b><span>Gas pores through the weld</span></button></li>
      </ol>
      <p class="note">Illustration of one weld seen five ways.</p>
    </div>
  </div>
  <canvas aria-hidden="true"></canvas>
</div></section>

<section class="story dark" id="train"><div class="stage">
  <div class="photo"><img src="{CDN}0fd4d8_f169f1b8e8f44012a1a7d64c46358fa3~mv2.jpg" width="2528" height="1686" alt="NDT training session at ASR Metallurgy" loading="lazy"></div>
  <div class="wrap over">
    <div class="tell"><h2>Train to do this yourself</h2><p>East India's first ASNT Authorised Training Centre.</p><p class="go"><a href="training.html">Courses and fees</a></p></div>
    <ol class="route"><li><h3>Learn</h3><p>Theory sessions online</p></li><li><h3>Practise</h3><p>Hands-on in a NABL-accredited laboratory</p></li><li><h3>Certify</h3><p>ASNT 9712 Level I and Level II</p></li></ol>
  </div>
</div></section>

<section class="band wrap finder">
  <h2><label for="ask">Find a test or standard</label></h2>
  <input id="ask" class="search" type="search" placeholder="Search by material, test or standard number" autocomplete="off" aria-describedby="try">
  <p class="try" id="try">Examples:<button data-try="stainless">Stainless</button><button data-try="E112">ASTM E112</button><button data-try="weld">Weld</button><button data-try="coating">Coating</button></p>
  <ul id="answers" class="rows">{ALL_ROWS}</ul>
  <a id="more" class="btn" href="tests.html">Browse every test</a>
</section>

<section class="band tint"><div class="wrap">
  <h2>Traceable from sample to report</h2>
  <ol class="steps">
    <li><h3>Registration</h3><p>Each sample and challan is logged in our laboratory management system and tracked throughout.</p></li>
    <li><h3>Preparation</h3><p>Specimens are prepared in-house on our own precision equipment.</p></li>
    <li><h3>Testing</h3><p>Calibrated instruments and documented procedures under ISO/IEC 17025.</p></li>
    <li><h3>Reporting</h3><p>Reports are generated from recorded data, with a complete audit trail.</p></li>
  </ol>
</div></section>

<section class="band dark"><div class="wrap split">
  <h2>Industries we serve</h2>
  <ul class="sectors"><li>Steel and metallurgical manufacturing</li><li>Power plants and energy</li><li>Oil, gas and refineries</li><li>Pipelines and infrastructure</li><li>Automotive and heavy engineering</li><li>Fertiliser and chemical plants</li><li>Cement and mining</li><li>Foundries, castings and fabrication</li></ul>
</div></section>
"""

tests = f"""
<div class="pagehead"><div class="wrap">
  <h1>Tests and standards</h1>
  <p class="lead">Search by test, material or standard number. Add what you need and send one enquiry.</p>
  <label class="sr" for="filter">Search tests</label>
  <input id="filter" class="search" type="search" placeholder="Search, e.g. ASTM A262, galvanised, hardness" autocomplete="off">
  <div class="chips" role="group" aria-label="Filter by discipline"><button aria-pressed="true" data-group="">All</button>{''.join(f'<button aria-pressed="false" data-group="{escape(g)}">{escape(g)}</button>' for g in TESTS)}</div>
</div></div>
<div class="wrap tests"><p id="status" role="status"></p>{test_rows()}
  <div id="empty" hidden><h2>Nothing matches that search</h2><p>We may still be able to help. <a href="contact.html">Send us the specification</a>.</p></div>
  <p class="fine">Not every method listed is necessarily within our NABL accreditation scope. Ask us to confirm before you order if your report must carry the NABL mark.</p>
</div>
<div id="tray" hidden><div class="wrap"><span></span><a class="btn light" href="contact.html">Continue to quote</a></div></div>
"""

COURSES = [
    ("Radiography testing (RT)", "18 days", "₹95,000", "Gamma ray (Ir-192) and X-ray techniques, darkroom work, film interpretation, exposure calculation and radiation safety."),
    ("Ultrasonic testing (UT)", "18 days", "₹90,000", "Pulse-echo, through-transmission and angle beam practice, with a flaw detector for each candidate."),
    ("Magnetic particle testing (MT)", "4 days", "₹65,000", "Yoke, head shot and central conductor techniques, dry and wet, visible and fluorescent."),
    ("Liquid penetrant testing (PT)", "4 days", "₹65,000", "Solvent-removable, water-washable and post-emulsifiable systems, dwell control and interpretation."),
]
courses = "".join(
    f'<tr><th scope="row">{n}<p>{d}</p></th><td data-l="Duration">{t}</td><td data-l="Fee">{f}</td><td><a class="btn line" href="contact.html?course={n}">Ask for batch dates<span class="sr"> for {n}</span></a></td></tr>'
    for n, t, f, d in COURSES
)

training = f"""
<div class="pagehead"><div class="wrap">
  <h1>NDT training and ASNT 9712 certification</h1>
  <p class="lead">ASNT 9712 certification belongs to you, not your employer. Train at East India's first ASNT Authorised Training Centre, with theory online and practicals in a NABL-accredited laboratory.</p>
</div></div>
<section class="band wrap">
  <h2>Level II courses</h2>
  <table><thead><tr><th scope="col">Method</th><th scope="col">Duration</th><th scope="col">Fee</th><th scope="col"><span class="sr">Enquire</span></th></tr></thead><tbody>{courses}</tbody></table>
  <p class="fine">Level I programmes are also offered. Contact us for Level I duration, fees and upcoming batch dates.</p>
</section>
<section class="band tint"><div class="wrap split">
  <h2>ASNT 9712 or SNT-TC-1A?</h2>
  <div class="prose">
    <p><strong>ASNT 9712</strong> is independent certification administered by the American Society for Nondestructive Testing. You keep it across employers, industries and borders.</p>
    <p><strong>SNT-TC-1A</strong> is certification under an employer's written practice. It is tied to the company that issues it.</p>
    <p>The programme is aligned with ANSI/ASNT CP-9712, ISO 9712:2021, ASNT SNT-TC-1A and ASNT CP-189.</p>
  </div>
</div></section>
"""


# Where the head sits in each source photo, as fractions of it: (width / height, hair top, chin, centre x), then
# an exposure factor to even out the lighting between photos.
# Used to show every face at the same size and height, whatever the original crop.
FACES = {
    "Aseem Kandulna": (1.0, 0.0625, 0.32, 0.48, 1.3),
    "Samir Kandulna": (770 / 1017, 0.155, 0.53, 0.47, 1.25),
    "Raju Pramanick": (1.0, 0.0, 0.48, 0.51, 1.12),
    "Dr. Amar E. Tigga": (1.0, 0.11, 0.447, 0.48, 1.2),
    "K. P. Mandal": (206 / 193, 0.053, 0.455, 0.513, 1.12),
    "Koushik Chakraborty": (1035 / 1025, 0.01, 0.617, 0.527, 1.18),
    "Sachin Verma": (1080 / 860, 0.05, 0.397, 0.51, 1.12),
    "Pushpendu Mandal": (477 / 620, 0.062, 0.53, 0.504, 1.12),
    "Abhishek Banerjee": (179 / 229, 0.007, 0.425, 0.545, 1.4),
}
# Source files too small for the tile, in pixels. The image CDN enlarges and sharpens these; it adds no new detail.
SMALL = {
    "Raju Pramanick": (170, 170),
    "Dr. Amar E. Tigga": (200, 200),
    "K. P. Mandal": (206, 193),
    "Abhishek Banerjee": (179, 229),
}
TILE = 5 / 6  # portrait tile, width / height
HEAD, HEADROOM = 0.46, 0.13  # share of the tile height
ON_LOCATION = {"Aseem Kandulna", "Dr. Amar E. Tigga"}  # real backdrops, so the photo must fill the whole tile


def person(name, role, photo, bio):
    aspect, top, chin, cx, exposure = FACES[name]
    # Match head size, but always cover the tile's width and reach its bottom edge
    height = max(HEAD / (chin - top), 1.03 * TILE / aspect, (1.01 - HEADROOM) / (1 - top))
    width = height * aspect / TILE
    left = min(0.0, max(1 - width, 0.5 - cx * width))
    y = HEADROOM - top * height
    if name in ON_LOCATION:
        y = min(y, -0.005)
    assert y + height >= 1, f"{name}: photo ends above the tile edge"
    if name in SMALL:
        w, h = SMALL[name]
        resize = f"fill/w_{w * 4},h_{h * 4},al_c,lg_2,q_92,usm_2.20_0.90_0.01"
    else:
        resize = "fit/w_900,h_900,q_90,usm_0.80_0.60_0.01"
    src = f"{CDN}{photo}/v1/{resize}/{photo}"
    return (
        f'<li><div class="face"><img src="{src}" alt="Portrait of {name}" loading="lazy" '
        f'style="width:{width:.1%};left:{left:.1%};top:{y:.1%};--exposure:{exposure}"></div>'
        f'<h3>{name}</h3><p class="role">{role}</p><p>{bio}</p></li>'
    )


people = [person(*p) for p in [
    ("Aseem Kandulna", "Managing Director and CEO", "0fd4d8_7beab65d7d044df4bf56bcb36164c3bd~mv2.jpg", "25+ years in business leadership, including senior roles at FINO Payments Bank and L&T Mutual Fund. Member of CII state and national startup councils."),
    ("Samir Kandulna", "CTO and Director, Technical", "0fd4d8_32ee41780c1b4b999eaf236e5df46161~mv2.jpg", "22+ years in quality management and steelmaking at Essar, Bhushan and Jindal Stainless; former Head of Quality and Process Control at BMW Group. Six Sigma expert."),
    ("Raju Pramanick", "Director, Compliance", "0fd4d8_494f2546019b43419b7cf1be1d85d280~mv2.png", "24+ years in steel quality systems: NABL, IATF, BIS, ISO and OHSAS. NDT Level II in UT and RT."),
    ("Dr. Amar E. Tigga", "Director, Non-Executive", "0fd4d8_fc344201fefa434d82ca69fb1a0bb695~mv2.jpg", "25+ years across mining operations, HR, marketing and strategy."),
    ("K. P. Mandal", "Manager, Non-Destructive Tests", "0fd4d8_eca00f7cb89c43a0834bd0850544d4ca~mv2.jpg", "30+ years in NDT. ASNT Level III in RT, UT, MT and PT; BARC-approved Radiological Safety Officer; training faculty."),
    ("Koushik Chakraborty", "Manager, Technical", "0fd4d8_d914568da5d742c48d924ad27d9b0486~mv2.jpg", "Runs laboratory operations and accreditation. Qualified NABL internal auditor for ISO/IEC 17025."),
    ("Sachin Verma", "Senior Engineer, DT", "0fd4d8_773cb5cb984f484aa65a458278c76acc~mv2.jpg", "Metallography, image analysis and optical emission spectrometry."),
    ("Pushpendu Mandal", "Senior Engineer, NDT", "0fd4d8_cf1e79dd05094854967d784b994e521c~mv2.jpg", "ASNT Level II in UT, RT, MT and PT; BARC Level I in radiation safety."),
    ("Abhishek Banerjee", "Sales Head", "0fd4d8_3cdb32e0b29e4c499665052d70fa68d3~mv2.jpg", "Your first contact for new work and client relationships."),
]]

company = f"""
<div class="pagehead"><div class="wrap">
  <h1>Founded on experience in the steel industry</h1>
  <p class="lead">ASR Metallurgy was founded in 2018 under the Startup India initiative. The founding team comes from steel manufacturers and advanced laboratories, with education from IIT, IIM and BIT.</p>
</div></div>
<section class="band wrap split">
  <h2>The laboratory</h2>
  <div class="prose">
    <p>Our Jamshedpur laboratory is NABL-accredited to ISO/IEC 17025:2017. We test stainless, alloy and carbon steels, aluminium alloys, cast irons and specialised engineering metals.</p>
    <p>We serve steel plants, power and energy, oil, gas and refineries, pipelines, automotive and heavy engineering, fertiliser and chemical plants, cement and mining, and foundries and fabrication units.</p>
  </div>
</section>
<section class="band tint"><div class="wrap"><h2>Directors</h2><ul class="people">{"".join(people[:4])}</ul><h2>Laboratory and sales</h2><ul class="people">{"".join(people[4:])}</ul></div></section>
"""

contact = f"""
<div class="pagehead"><div class="wrap"><h1>Request a quote</h1><p class="lead">Tell us the material, the standard and how many samples. Or call us, Monday to Saturday, 9 am to 7 pm.</p></div></div>
<div class="wrap contact">
  <form id="quote" data-email="{EMAIL}" novalidate>
    <div class="row"><label>Your name <input name="name" autocomplete="name" required></label>
    <label>Company <input name="company" autocomplete="organization"></label></div>
    <div class="row"><label>Email <input name="email" type="email" autocomplete="email" required></label>
    <label>Phone <input name="phone" type="tel" autocomplete="tel"></label></div>
    <fieldset id="picked" hidden><legend>Selected tests</legend><ul></ul></fieldset>
    <label>Details <textarea name="details" rows="6" required placeholder="Material and grade, standard, number of samples, date needed"></textarea></label>
    <p id="error" role="alert"></p>
    <div class="actions"><button class="btn">Open in my email app</button><button type="button" class="btn line" id="copy">Copy enquiry</button></div>
    <p class="fine">This prepares an email to {EMAIL}. Nothing is sent until you send it.</p>
  </form>
  <aside class="links">
    <h2>Call</h2>{''.join(f'<a class="tel" href="tel:{t}">{d}</a>' for d, t in PHONES)}
    <h2>Send samples to</h2><p>{ADDRESS}</p>
    <a href="https://www.google.com/maps/search/?api=1&query=ASR+Metallurgy+Sonari+Jamshedpur">Open in Google Maps</a>
  </aside>
</div>
"""

OUT.mkdir(exist_ok=True)
for f in (SRC := Path(__file__).parent / "src").iterdir():
    (OUT / f.name).write_text(f.read_text())
page("index.html", "ASR Metallurgy | NABL-accredited metal testing and NDT, Jamshedpur", "NABL-accredited metallurgical testing, NDT, third-party inspection and ASNT 9712 training in Jamshedpur.", home, '<script src="specimen.js"></script><script src="stories.js"></script>')
page("tests.html", "Tests and standards | ASR Metallurgy", "Search metal tests by name, material or standard number.", tests)
page("training.html", "ASNT 9712 NDT training | ASR Metallurgy", "ASNT 9712 Level I and II training in RT, UT, MT and PT in Jamshedpur.", training)
page("company.html", "Company and people | ASR Metallurgy", "The laboratory and team behind ASR Metallurgy.", company)
page("contact.html", "Request a quote | ASR Metallurgy", "Request a testing, inspection or training quote.", contact)
print("built", len(list(OUT.iterdir())), "files")
