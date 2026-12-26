"""Writes the three pages from shared parts. Run: python3 tools/build-pages.py"""
import json, os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
cat = json.load(open(f'{root}/data/catalogue.json'))
at = {p['handle']: i for i, p in enumerate(cat)}
STORE = 'https://www.vaarya.com'

def page(file, title, desc, body, scripts='', cls=''):
    nav = ''.join(f'<li><a href="shop.html?in={k}">{n}</a></li>' for k, n in [('rings','Rings'),('pendants','Pendants'),('earrings','Earrings'),('men','For men')])
    html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#cfe3e7">
<link rel="icon" href="img/site/icon.svg" type="image/svg+xml">
<link rel="preload" href="fonts/jost.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/site.css">
{scripts}
</head>
<body class="{cls}">
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="logo" href="index.html" aria-label="Vaarya home"></a>
  <nav aria-label="Main"><ul>{nav}<li><a href="care.html">Care</a></li></ul></nav>
</header>
<main id="main">
{body}
</main>
<footer class="foot">
  <a class="logo" href="index.html" aria-label="Vaarya home"></a>
  <ul>
    <li><a href="shop.html">All jewelry</a></li><li><a href="care.html#shipping">Shipping</a></li><li><a href="care.html#returns">Returns</a></li>
    <li><a href="care.html#warranty">Warranty</a></li><li><a href="care.html#certificates">Certificates</a></li><li><a href="{STORE}/pages/terms-conditions">Terms</a></li>
  </ul>
  <ul>
    <li><a href="mailto:sales@vaarya.com">sales@vaarya.com</a></li><li><a href="https://www.instagram.com/vaaryajewels/">Instagram</a></li><li><a href="https://www.facebook.com/vaaryajewels/">Facebook</a></li>
  </ul>
</footer>
</body>
</html>
'''
    open(f'{root}/{file}', 'w').write(html)

def money(n): return f'${n:,.0f}'
def label(p): return {'white':'White gold','yellow':'Yellow gold','two-tone':'Two-tone gold'}[p['metal']]
def card(h):
    p = cat[at[h]]; i = at[h]
    return f'''<li><a class="card" href="shop.html#{h}"><span class="shot"><img src="img/products/{i:02d}-0.webp" alt="{p['kind']} in {label(p).lower()}" width="900" height="900" loading="lazy"><img src="img/products/{i:02d}-1.webp" alt="" width="900" height="900" loading="lazy"></span>
<span class="name">{p['kind']}</span><span class="price">{money(p['price'])}</span><span class="spec">{p['carat'].replace('.00','')} ct, {label(p).lower()}{'' if p['available'] else ', sold out'}</span></a></li>'''

def scene(n, id, h2, text, white, yellow, name, spec, more):
    p = cat[at[white]]; y = f' data-yellow="{yellow}"' if yellow else ''
    w = f' data-white="{white}"' if yellow else ''
    return f'''<section class="scene s{n}" id="{id}" aria-labelledby="{id}-h">
  <img class="still" src="img/products/{at[white]:02d}-0.webp" alt="{name}" width="900" height="900" loading="lazy">
  <div class="say"><h2 id="{id}-h">{h2}</h2><p>{text}</p></div>
  <div class="buy">
    <p><strong>{name}</strong><br>{spec}<br>{money(p['price'])}</p>
    <p class="go"><a class="btn" href="shop.html#{white}"{w}{y}>See this piece</a><a class="link" href="shop.html?in={id}">{more}</a></p>
  </div>
</section>'''
count = lambda c: sum(p['cat'] == c for p in cat)
gold = '14K <span data-metal>white</span> gold'
scenes = '\n'.join([
 scene(1,'rings','A circle never breaks.','The same diamond, now held by four prongs, ringed with smaller ones and set on a band that carries more down each side.','r0002a07514w','r0002a07514y','Halo engagement ring',f'3/4 carat total, {gold}',f'All {count("rings")} rings'),
 scene(2,'pendants','Honor history, create a legacy.','Lifted off the band and hung from a slim bar of diamonds, so it moves when you do.','p000207514w','p000207514y','Halo bar pendant',f'3/4 carat total, {gold}',f'All {count("pendants")} pendants'),
 scene(3,'earrings','Show your true self.','One becomes two. Each stud closes with a threaded post and a screw back.','e000207514w','e000207514y','Halo stud earrings',f'3/4 carat total, {gold}',f'All {count("earrings")} earrings'),
 scene(4,'men','Be there when it matters.','Black diamonds, packed edge to edge in white gold ovals.','c000620014k','','Black diamond cufflinks','2 carats total, 14K white gold',f'All {count("men")} pieces for men'),
])
picks = ['sghdn05014wf','r0022b02514y','gia-certified-natural-diamonds-cross-pendant-necklace-charm-14k-white-gold-1-4-ctw','r0022a05014w','e000707514y',
  next(p['handle'] for p in cat if p['kind']=='Solitaire pendant' and p['metal']=='yellow'),'r0002ab10014y',next(p['handle'] for p in cat if p['kind']=="Men's ring" and p['carat']=='3/4')]
page('index.html','Vaarya | Natural diamond jewelry, handmade in New York','Natural, conflict free diamond rings, pendants, earrings and cufflinks in 14K gold, handmade in New York.',f'''
<div class="story" data-at="0">
  <div class="track"><div class="stage"><canvas aria-hidden="true"></canvas>
    <fieldset class="metal"><legend class="sr">Gold color</legend>
      <label><input type="radio" name="metal" value="white" checked><span>White gold</span></label>
      <label><input type="radio" name="metal" value="yellow"><span>Yellow gold</span></label>
    </fieldset></div></div>
  <section class="scene s0">
    <h1><span>Precious</span> <span>Eternal</span> <span>Real</span></h1>
    <img class="still" src="img/products/27-0.webp" alt="Diamond stud earrings" width="900" height="900">
    <div class="open"><p>Natural diamond jewelry in 14K gold, handmade in New York’s Diamond District.</p>
    <p class="hint">Drag the diamond to turn it</p>
    <p class="go"><a class="btn" href="shop.html">Shop all jewelry</a></p></div>
  </section>
{scenes}
</div>
<section class="picks wrap" aria-labelledby="picks-h">
  <h2 id="picks-h">From {money(min(p['price'] for p in cat))} studs to a bridal set</h2>
  <ul class="grid">{''.join(card(h) for h in picks)}</ul>
  <p><a class="btn" href="shop.html">See all {len(cat)} pieces</a></p>
</section>
<section class="name" aria-labelledby="name-h">
  <img src="img/site/pendants.jpg" alt="A family with grandparents, parents and children laughing together on a sofa" width="960" height="623" loading="lazy">
  <div><h2 id="name-h">Vaarya is Sanskrit for treasure.</h2>
  <p>Our founders have worked in diamonds for more than 25 years. They buy rough stones directly from Kimberley Process certified sources, have them cut and polished by master cutters, and have each piece made by hand in New York.</p>
  <p>Buying at the source is also how the prices stay low.</p></div>
</section>
<section class="after wrap" aria-labelledby="after-h">
  <h2 id="after-h">After it leaves the bench</h2>
  <dl>
    <div><dt>Shipping is free</dt><dd>Expedited to any street address in the continental U.S. <a href="care.html#shipping">Shipping</a></dd></div>
    <div><dt>30 days to change your mind</dt><dd>Unworn and in its box, for a full refund including tax. <a href="care.html#returns">Returns</a></dd></div>
    <div><dt>Looked after for life</dt><dd>Cleaning, polishing, diamond tightening and rhodium plating at no charge. <a href="care.html#warranty">Warranty</a></dd></div>
    <div><dt>Checked by a lab</dt><dd>Independently certified natural diamonds. Each listing names the lab. <a href="care.html#certificates">Certificates</a></dd></div>
  </dl>
</section>''','<link rel="modulepreload" href="vendor/three.module.min.js"><link rel="modulepreload" href="vendor/three.core.min.js"><link rel="modulepreload" href="js/gem.js"><link rel="modulepreload" href="js/pieces.js">\n<script type="module" src="js/stage.js"></script>','home')

page('shop.html','Shop diamond jewelry | Vaarya','Browse Vaarya rings, pendants, earrings and cufflinks by metal and price.','''
<section class="shop wrap">
  <h1>All jewelry</h1>
  <form class="filters" aria-label="Filter the jewelry">
    <fieldset class="tabs"><legend class="sr">Type of jewelry</legend>
      <label><input type="radio" name="in" value="" checked><span>Everything</span></label><label><input type="radio" name="in" value="rings"><span>Rings</span></label>
      <label><input type="radio" name="in" value="pendants"><span>Pendants</span></label><label><input type="radio" name="in" value="earrings"><span>Earrings</span></label>
      <label><input type="radio" name="in" value="men"><span>For men</span></label></fieldset>
    <label>Gold <select name="metal"><option value="">Any color</option><option value="white">White</option><option value="yellow">Yellow</option><option value="two-tone">Two-tone</option></select></label>
    <label>Price <select name="price"><option value="">Any price</option><option value="0-999">Under $1,000</option><option value="1000-1999">$1,000 to $1,999</option><option value="2000-99999">$2,000 and up</option></select></label>
    <label>Order <select name="sort"><option value="">Lowest price first</option><option value="down">Highest price first</option></select></label>
  </form>
  <p class="count" aria-live="polite"></p>
  <ul class="grid" id="list"></ul>
</section>
<dialog class="piece" aria-labelledby="piece-h"></dialog>
<noscript><p class="wrap">This page needs JavaScript. You can also browse <a href="https://www.vaarya.com">vaarya.com</a>.</p></noscript>''','<script type="module" src="js/shop.js"></script>')

page('care.html','Shipping, returns, warranty and certificates | Vaarya','How Vaarya ships, takes returns, looks after your jewelry for life and certifies its diamonds.','''
<div class="care wrap">
  <h1>Care and returns</h1>
  <section id="shipping"><h2>Shipping</h2><div><p>Expedited shipping is free to any street address in the continental U.S.</p><p>Orders ship on business days, not on weekends or holidays.</p></div></section>
  <section id="returns"><h2>Returns</h2><div><p>You have 30 days from the shipping date on your invoice. Email <a href="mailto:sales@vaarya.com?subject=Heartbreaking%20News">sales@vaarya.com</a> with the subject “Heartbreaking News” and we will send a return label.</p><p>Send the piece back unworn, in its original box, with the receipt, certificate and any free items. Once it passes inspection you get the full price back, including tax.</p><p>Pieces that have been worn, damaged, altered, resized or custom made cannot be returned.</p></div></section>
  <section id="warranty"><h2>Lifetime warranty</h2><div><p>Cleaning, polishing, diamond tightening and rhodium plating are free for as long as you own the piece.</p><p>Email us for the shipping address, and tell us where you bought the piece and the order number. Include a return label. We suggest insuring the parcel and asking for a signature both ways, because we cannot cover loss or damage in the post.</p><p>The warranty ends if another jeweler customizes, repairs or resizes the piece.</p><p>Want to add or change gold, diamonds or platinum in something you own? Email us and we will talk it through.</p></div></section>
  <section id="certificates"><h2>Certificates</h2><div><p>Vaarya diamonds are natural and conflict free, bought from sources certified under the Kimberley Process.</p><p>Pieces are graded by an independent laboratory. Each listing names the lab, along with the color and clarity range of the stones.</p></div></section>
  <section id="contact"><h2>Contact</h2><div><p><a href="mailto:sales@vaarya.com">sales@vaarya.com</a></p></div></section>
</div>''')
print('pages written')
