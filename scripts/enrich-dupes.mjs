/**
 * Enrich SILLAGE catalog.json with comprehensive real-world OG <-> Dupe links
 * across all 33 Niche & Designer houses, plus vendor-prefix cleanup on bottle names.
 */

import fs from 'node:fs';
import path from 'node:path';

const CATALOG_PATH = path.resolve('C:/Users/RJ/.gemini/antigravity/scratch/sillage-archive/data/catalog.json');
const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));

// Strip marketplace liquidation/decant prefixes for crisp gallery titles
for (const item of catalog) {
  if (typeof item.name === 'string') {
    item.name = item.name
      .replace(/^\(Liquidation\/Delisting Soon\)\s*/i, '')
      .replace(/^Decant\s*-\s*/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
}

const byId = new Map(catalog.map((f) => [f.id, f]));
const ogs = catalog.filter((f) => f.category === 'niche' || f.category === 'designer');

function findOg(housePattern, namePatterns) {
  const candidates = ogs.filter((f) => housePattern.test(f.house));
  for (const rx of namePatterns) {
    const exact = candidates.find((f) => rx.test(f.name) || rx.test(f.id));
    if (exact) return exact;
  }
  return null;
}

/**
 * Each mapping rule pairs an OG house/bottle pattern with verified ME / Indonesian dupe bottle patterns.
 * Preserves any hand-curated ogId that is already set.
 */
const DUPE_RULES = [
  // DIOR
  {
    ogHouse: /^Dior$/i,
    ogNames: [/^Sauvage Elixir$/i, /sauvage.*elixir/i],
    dupes: [
      { pat: /salvo elixir|asad elixir|urban man elixir|nocturno elixir|elixir saviour/i, closeness: 92, verdict: 'Rich spicy-lavender licorice dupe capturing Sauvage Elixir\'s dense ambroxan trail.' }
    ]
  },
  {
    ogHouse: /^Dior$/i,
    ogNames: [/^Sauvage Eau de Parfum$/i, /^Sauvage Extrait$/i, /sauvage/i],
    dupes: [
      { pat: /modest une|feroce pour homme|salvo(?!.*elixir)|privezarah|urban man(?!.*elixir)/i, closeness: 90, verdict: 'Crisp Calabrian bergamot, Sichuan pepper, and ambroxan dupe faithful to Dior Sauvage.' }
    ]
  },
  {
    ogHouse: /^Dior$/i,
    ogNames: [/Homme Intense/i, /Homme.*Parfum/i, /^Homme 2025 Parfum$/i],
    dupes: [
      { pat: /frenetic homme intense|essencia la homme le parfum|kayaan classic/i, closeness: 91, verdict: 'Velvety iris butter, ambrette seed, and cedarwood dupe channeling Dior Homme Intense.' }
    ]
  },
  {
    ogHouse: /^Dior$/i,
    ogNames: [/Gris Dior|La Collection Priv.*Gris/i],
    dupes: [
      { pat: /gray ash|grise$/i, closeness: 90, verdict: 'Chypre moss, Turkish rose, and crisp patchouli interpretation of Gris Dior.' }
    ]
  },
  {
    ogHouse: /^Dior$/i,
    ogNames: [/Tobacolor/i],
    dupes: [
      { pat: /smoky.*tabac|tobacco rouge/i, closeness: 91, verdict: 'Honeyed peach-hookah tobacco and plum ember dupe capturing Dior Tobacolor.' }
    ]
  },
  {
    ogHouse: /^Dior$/i,
    ogNames: [/Oud Ispahan/i],
    dupes: [
      { pat: /royal ispahan/i, closeness: 89, verdict: 'Smoky damask rose, labdanum, and oud accord echoing Dior Oud Ispahan.' }
    ]
  },
  {
    ogHouse: /^Dior$/i,
    ogNames: [/Feve Delicieuse|Bois Talisman/i],
    dupes: [
      { pat: /frenetic delicieuse/i, closeness: 91, verdict: 'Roasted tonka bean, sour cherry, and praline cocoa dupe inspired by Feve Delicieuse.' }
    ]
  },

  // ROJA PARFUMS
  {
    ogHouse: /Roja/i,
    ogNames: [/Elysium/i],
    dupes: [
      { pat: /imperium(?!.*velixir)/i, closeness: 89, verdict: 'Sparkling grapefruit, juniper, and vetiver dupe channeling Roja Elysium.' }
    ]
  },
  {
    ogHouse: /Roja/i,
    ogNames: [/Enigma/i],
    dupes: [
      { pat: /enigma une|whiskey intense/i, closeness: 90, verdict: 'Cognac, Madagascar vanilla, and tobacco spice dupe inspired by Roja Enigma Parfum.' }
    ]
  },
  {
    ogHouse: /Roja/i,
    ogNames: [/Apex/i],
    dupes: [
      { pat: /^Apex$/i, closeness: 88, verdict: 'Pine needle, cypress resin, and leathery chypre dupe matching Roja Apex.' }
    ]
  },

  // AMOUAGE
  {
    ogHouse: /Amouage/i,
    ogNames: [/^Interlude Man$/i, /Interlude/i],
    dupes: [
      { pat: /supremacy incense|supermacy incense|^Killer Oud$/i, closeness: 91, verdict: 'Oregano smoke, opoponax incense, and charred oud dupe capturing Amouage Interlude Man.' }
    ]
  },
  {
    ogHouse: /Amouage/i,
    ogNames: [/Jubilation/i],
    dupes: [
      { pat: /killer oud jubilant/i, closeness: 89, verdict: 'Blackberry honey, frankincense, and myrrh dupe echoing Amouage Jubilation XXV.' }
    ]
  },
  {
    ogHouse: /Amouage/i,
    ogNames: [/Reflection/i],
    dupes: [
      { pat: /khaltat.*reflection|killer oud nights|glacier.*homme/i, closeness: 85, verdict: 'Crisp rosemary, neroli, and white sandalwood inspired by Amouage Reflection Man.' }
    ]
  },
  {
    ogHouse: /Amouage/i,
    ogNames: [/Beach Hut/i, /Ashore/i],
    dupes: [
      { pat: /killer oud cabana/i, closeness: 88, verdict: 'Green galbanum, wild mint, and ivy moss dupe channeling Amouage Beach Hut Man.' }
    ]
  },

  // PENHALIGON'S
  {
    ogHouse: /Penhaligon/i,
    ogNames: [/Lord George/i],
    dupes: [
      { pat: /noble george/i, closeness: 90, verdict: 'Brandy, warm ambergris, and shaving soap tonka dupe inspired by Lord George.' }
    ]
  },
  {
    ogHouse: /Penhaligon/i,
    ogNames: [/Halfeti/i],
    dupes: [
      { pat: /mohra silky|ajayeb|halfeti/i, closeness: 86, verdict: 'Spiced cypress, damask rose, and smoky oud inspired by Penhaligon\'s Halfeti.' }
    ]
  },

  // MEMO PARIS
  {
    ogHouse: /Memo/i,
    ogNames: [/African Leather/i],
    dupes: [
      { pat: /la african drummer|afro leather/i, closeness: 88, verdict: 'Cardamom-spiced suede, geranium, and vetiver dupe inspired by Memo African Leather.' }
    ]
  },
  {
    ogHouse: /Memo/i,
    ogNames: [/Italian Leather/i],
    dupes: [
      { pat: /italian leather/i, closeness: 89, verdict: 'Green tomato leaf, powdery iris, and supple leather inspired by Memo Italian Leather.' }
    ]
  },

  // FREDERIC MALLE
  {
    ogHouse: /Frederic Malle/i,
    ogNames: [/Portrait of a Lady/i],
    dupes: [
      { pat: /unique portrait|abstract portrait|abstrat portrait|revival portrait/i, closeness: 90, verdict: 'Turkish rose, clove incense, and dark patchouli dupe matching Portrait of a Lady.' }
    ]
  },

  // MONTALE & MANCERA
  {
    ogHouse: /Montale/i,
    ogNames: [/Arabians Tonka/i],
    dupes: [
      { pat: /arabians|karat|arabian treasure|dubai night/i, closeness: 88, verdict: 'Saffron, burnt sugar tonka, and oud rose projection beast inspired by Arabians Tonka.' }
    ]
  },
  {
    ogHouse: /Montale/i,
    ogNames: [/Intense Cafe|Honey Aoud|Roses Musk/i],
    dupes: [
      { pat: /monster cafe|cafe n' cream|roses vanilla/i, closeness: 89, verdict: 'Roasted espresso, sugared rose jam, and vanilla musk dupe channeling Montale.' }
    ]
  },
  {
    ogHouse: /Mancera/i,
    ogNames: [/Red Tobacco/i],
    dupes: [
      { pat: /mysterious tobacco|opus magnum|tobacco myth|spicy tobacco/i, closeness: 89, verdict: 'Cinnamon-drenched Cuban tobacco leaf and smoky patchouli inspired by Red Tobacco.' }
    ]
  },
  {
    ogHouse: /Mancera/i,
    ogNames: [/Cedrat Boise/i],
    dupes: [
      { pat: /cedrat essense|citrus.*wood/i, closeness: 88, verdict: 'Sicilian lemon, blackcurrant, and smoky leather cedar matching Mancera Cedrat Boise.' }
    ]
  },
  {
    ogHouse: /Mancera/i,
    ogNames: [/Instant Crush/i],
    dupes: [
      { pat: /instant|velvet gold|oud saffron/i, closeness: 87, verdict: 'Saffron, Moroccan rose, and creamy amberwood dupe inspired by Instant Crush.' }
    ]
  },

  // CREED
  {
    ogHouse: /^Creed$/i,
    ogNames: [/^Aventus$/i],
    dupes: [
      { pat: /supremacy silver|supremacy black noir|nitro black|club de nuit intense|cdn club de nuit|sharaf the club/i, closeness: 90, verdict: 'Smoky birch pineapple and blackcurrant dupe echoing Creed Aventus.' }
    ]
  },
  {
    ogHouse: /^Creed$/i,
    ogNames: [/Silver Mountain Water/i],
    dupes: [
      { pat: /supremacy in heaven|al wisam day|derby club house blanche/i, closeness: 89, verdict: 'Inky blackcurrant, crisp green tea, and alpine musk dupe matching Silver Mountain Water.' }
    ]
  },
  {
    ogHouse: /^Creed$/i,
    ogNames: [/Green Irish Tweed/i],
    dupes: [
      { pat: /amber oud carbon|pendora irish green|irish green|tres bon/i, closeness: 90, verdict: 'Crisp violet leaf, lemon verbena, and sandalwood dupe capturing Green Irish Tweed.' }
    ]
  },
  {
    ogHouse: /^Creed$/i,
    ogNames: [/Mill.*Imp.*rial/i],
    dupes: [
      { pat: /milestone|gold edition extreme|santal bloom/i, closeness: 90, verdict: 'Salted melon, marine iris, and Sicilian citrus dupe inspired by Creed Millesime Imperial.' }
    ]
  },
  {
    ogHouse: /^Creed$/i,
    ogNames: [/Royal Oud/i],
    dupes: [
      { pat: /ministry of oud royal oud|oud royal ministry/i, closeness: 89, verdict: 'Dry atlas cedar, pink pepper, and angelica root dupe matching Creed Royal Oud.' }
    ]
  },
  {
    ogHouse: /^Creed$/i,
    ogNames: [/Virgin Island Water/i],
    dupes: [
      { pat: /coconut lagoon|ba ha mas|hawaii/i, closeness: 86, verdict: 'Zesty lime, coconut milk, and white rum tropical accord inspired by Virgin Island Water.' }
    ]
  },

  // LOUIS VUITTON
  {
    ogHouse: /Louis Vuitton/i,
    ogNames: [/^Imagination$/i],
    dupes: [
      { pat: /aqua dubai|imagine dubai|art of arabia|slow living|breeze/i, closeness: 91, verdict: 'Bright citron, Nigerian ginger, and Ceylon black tea dupe inspired by LV Imagination.' }
    ]
  },
  {
    ogHouse: /Louis Vuitton/i,
    ogNames: [/Ombre Nomade/i],
    dupes: [
      { pat: /jean lowe noir|lueur d'espoir ambre|lueur ambre|ombre oud intense|monopoly 002/i, closeness: 92, verdict: 'Smoky raspberry incense, birch tar, and rich agarwood dupe capturing LV Ombre Nomade.' }
    ]
  },
  {
    ogHouse: /Louis Vuitton/i,
    ogNames: [/L'Immensit/i],
    dupes: [
      { pat: /jean lowe immortel|vibe|nocturno|glacier/i, closeness: 91, verdict: 'Zesty grapefruit, crushed ginger, and marine ambroxan dupe matching LV L\'Immensite.' }
    ]
  },
  {
    ogHouse: /Louis Vuitton/i,
    ogNames: [/Pacific Chill/i],
    dupes: [
      { pat: /^Pinnace$|pacific aura|pacific blue|rare reef/i, closeness: 91, verdict: 'Chilled blackcurrant, crushed mint, and apricot citrus dupe matching LV Pacific Chill.' }
    ]
  },
  {
    ogHouse: /Louis Vuitton/i,
    ogNames: [/Afternoon Swim/i],
    dupes: [
      { pat: /utopia|north stag quatre|odyssey limoni/i, closeness: 90, verdict: 'Sun-drenched Mandarin orange, Sicilian bergamot, and salty ambergris dupe matching Afternoon Swim.' }
    ]
  },
  {
    ogHouse: /Louis Vuitton/i,
    ogNames: [/Nouveau Monde|Matiere Noire|Les Sables Roses/i],
    dupes: [
      { pat: /jean lowe fraiche|jean lowe maitre/i, closeness: 90, verdict: 'Resinous saffron cocoa leather and dark rose dupe inspired by LV Private Collection.' }
    ]
  },

  // TOM FORD
  {
    ogHouse: /Tom Ford/i,
    ogNames: [/^Oud Wood$/i],
    dupes: [
      { pat: /dark aoud|woody oud|ouddiction/i, closeness: 90, verdict: 'Creamy rosewood, cardamom spice, and dry agarwood dupe matching Tom Ford Oud Wood.' }
    ]
  },
  {
    ogHouse: /Tom Ford/i,
    ogNames: [/Tobacco Vanille/i],
    dupes: [
      { pat: /eternal touch|tobacco touch|charuto tobacco vanille|tobacco leaf|zenith tobacco|alhambra smoky/i, closeness: 92, verdict: 'Warm clove-spiced cured tobacco, dried fruit, and creamy vanilla dupe matching Tobacco Vanille.' }
    ]
  },
  {
    ogHouse: /Tom Ford/i,
    ogNames: [/Lost Cherry/i],
    dupes: [
      { pat: /forbidden love|lovely cherie|lush cherry|boozy cherry|ophidian black cherry|cherry buzz/i, closeness: 91, verdict: 'Liquor-soaked sour cherry, bitter almond, and peru balsam dupe matching TF Lost Cherry.' }
    ]
  },
  {
    ogHouse: /Tom Ford/i,
    ogNames: [/Bitter Peach/i],
    dupes: [
      { pat: /coral blush|bright peach|intense peach|just peach|sour peach|peach please|noir de peche/i, closeness: 91, verdict: 'Syrupy blood orange, honeyed vineyard peach, and davana rum dupe matching TF Bitter Peach.' }
    ]
  },
  {
    ogHouse: /Tom Ford/i,
    ogNames: [/Tuscan Leather/i],
    dupes: [
      { pat: /smoky touch|toscano leather|la yuqawam(?!.*ambergris)|smoky leather|warm leather/i, closeness: 92, verdict: 'Saffron, raspberry leather, and birch suede dupe matching Tom Ford Tuscan Leather.' }
    ]
  },
  {
    ogHouse: /Tom Ford/i,
    ogNames: [/Ombr.*Leather/i],
    dupes: [
      { pat: /opulence leather|amber.*leather|velvet noir/i, closeness: 92, verdict: 'Cardamom, jasmine sambac, and supple black hide dupe matching TF Ombre Leather.' }
    ]
  },
  {
    ogHouse: /Tom Ford/i,
    ogNames: [/Neroli Portofino/i],
    dupes: [
      { pat: /pacific blue|neroli$|vibrant orange.*neroli|porto neroli/i, closeness: 90, verdict: 'Sunlit Tunisian neroli, bitter orange leaf, and Italian lemon dupe matching Neroli Portofino.' }
    ]
  },
  {
    ogHouse: /Tom Ford/i,
    ogNames: [/Fucking Fabulous/i],
    dupes: [
      { pat: /fusion intense|fabulo/i, closeness: 90, verdict: 'Roasted almond, clary sage, and matte tonka leather dupe matching TF Fucking Fabulous.' }
    ]
  },
  {
    ogHouse: /Tom Ford/i,
    ogNames: [/Ebene Fume/i],
    dupes: [
      { pat: /ebony fume|incense ebony/i, closeness: 90, verdict: 'Smoky palo santo wood, cade oil, and labdanum incense dupe matching TF Ebene Fume.' }
    ]
  },
  {
    ogHouse: /Tom Ford/i,
    ogNames: [/Soleil Blanc/i],
    dupes: [
      { pat: /simply blanc|coconuts|coconut dreams/i, closeness: 88, verdict: 'Creamy pistachio, ylang-ylang, and solar coco de mer accord inspired by Soleil Blanc.' }
    ]
  },
  {
    ogHouse: /Tom Ford/i,
    ogNames: [/Rose Prick/i],
    dupes: [
      { pat: /pink velvet.*rose petals|rose petals|icy roses/i, closeness: 89, verdict: 'Spiced Turkish rose, Sichuan pepper, and golden turmeric dupe matching TF Rose Prick.' }
    ]
  },

  // PARFUMS DE MARLY
  {
    ogHouse: /Parfums de Marly/i,
    ogNames: [/^Layton$/i],
    dupes: [
      { pat: /xclusif oud bleu|orientica royal bleu|royal bleu|dusk/i, closeness: 92, verdict: 'Crisp apple, spiced cardamom, and Mentholated vanilla woods matching PDM Layton.' }
    ]
  },
  {
    ogHouse: /Parfums de Marly/i,
    ogNames: [/^Altha/i],
    dupes: [
      { pat: /liquid brun/i, closeness: 95, verdict: 'Bourbon vanilla, cinnamon bark, and praline dupe near-identical to PDM Althair.' }
    ]
  },
  {
    ogHouse: /Parfums de Marly/i,
    ogNames: [/Delina/i],
    dupes: [
      { pat: /delilah|mystique bouquet|velvet rouge/i, closeness: 91, verdict: 'Tangy rhubarb, sweet lychee, and cashmere Turkish rose dupe matching PDM Delina.' }
    ]
  },
  {
    ogHouse: /Parfums de Marly/i,
    ogNames: [/Sedley/i],
    dupes: [
      { pat: /sedley|maahir legacy|odyssey aqua/i, closeness: 90, verdict: 'Spearmint, iced lime, and crisp geraniumambroxan dupe matching PDM Sedley.' }
    ]
  },
  {
    ogHouse: /Parfums de Marly/i,
    ogNames: [/Haltane/i],
    dupes: [
      { pat: /oudain|oude|badee.*honor/i, closeness: 88, verdict: 'Clary sage, golden saffron, and praline agarwood dupe matching PDM Haltane.' }
    ]
  },
  {
    ogHouse: /Parfums de Marly/i,
    ogNames: [/Carlisle|Herod/i],
    dupes: [
      { pat: /exclusif tabac|hercules/i, closeness: 90, verdict: 'Cinnamon pipe tobacco, osmanthus, and dark patchouli vanilla inspired by PDM.' }
    ]
  },

  // MFK
  {
    ogHouse: /Francis Kurkdjian/i,
    ogNames: [/Baccarat Rouge 540/i],
    dupes: [
      { pat: /la rouge baroque|baroque rouge|amber rouge|amber oud ruby|amber oud rouge/i, closeness: 93, verdict: 'Burnt sugar saffron, fir balsam, and crystal ambroxan dupe matching BR540.' }
    ]
  },
  {
    ogHouse: /Francis Kurkdjian/i,
    ogNames: [/Oud Satin Mood/i],
    dupes: [
      { pat: /baroque satin oud|ministry of oud satin|oud satin ministry/i, closeness: 92, verdict: 'Powdery violet, sweet Bulgarian rose jam, and smooth benzoin oud matching Oud Satin Mood.' }
    ]
  },
  {
    ogHouse: /Francis Kurkdjian/i,
    ogNames: [/Grand Soir/i],
    dupes: [
      { pat: /eternal oud|soiree|north stag neuf/i, closeness: 91, verdict: 'Luminous Spanish labdanum, tonka bean, and warm amber resin dupe matching MFK Grand Soir.' }
    ]
  },

  // XERJOFF
  {
    ogHouse: /Xerjoff/i,
    ogNames: [/Erba Pura/i],
    dupes: [
      { pat: /amber oud gold(?!.*aqua)|royal amber(?!.*oud)|badee al oud sublime|ana abiyedh(?!.*poudree)/i, closeness: 92, verdict: 'Mediterranean fruit basket drenched in clean white musk and amber matching Erba Pura.' }
    ]
  },
  {
    ogHouse: /Xerjoff/i,
    ogNames: [/Naxos/i],
    dupes: [
      { pat: /reyna|naxos|voux elegante|frenetic tobacco honey/i, closeness: 90, verdict: 'Calabrian bergamot, wild honey, and lavender tobacco dupe matching Xerjoff Naxos.' }
    ]
  },

  // KILIAN PARIS
  {
    ogHouse: /Kilian/i,
    ogNames: [/Angels.*Share/i],
    dupes: [
      { pat: /kismet magic|royal blend|sharaf|khamrah/i, closeness: 91, verdict: 'Warm oak cognac, cinnamon bark, and praline vanilla dupe inspired by Angels\' Share.' }
    ]
  },
  {
    ogHouse: /Kilian/i,
    ogNames: [/Black Phantom/i],
    dupes: [
      { pat: /dark espresso|coffee.*irish|spectre wraith/i, closeness: 89, verdict: 'Dark rum, espresso, sandalwood, and dark chocolate caramel inspired by Black Phantom.' }
    ]
  },
  {
    ogHouse: /Kilian/i,
    ogNames: [/Apple Brandy/i],
    dupes: [
      { pat: /mawj appletini|apple/i, closeness: 87, verdict: 'Crisp green apple, aged oak brandy, and ambroxan dupe inspired by Apple Brandy.' }
    ]
  },

  // INITIO
  {
    ogHouse: /Initio/i,
    ogNames: [/Oud for Greatness/i],
    dupes: [
      { pat: /oud for glory|supremacy in oud|greatest oud|greatest ministry|glorify/i, closeness: 93, verdict: 'Dry nutmeg, saffron, lavender, and dark patchouli oud dupe matching Oud for Greatness.' }
    ]
  },
  {
    ogHouse: /Initio/i,
    ogNames: [/Atomic Rose/i],
    dupes: [
      { pat: /amethyst(?!.*fusion)/i, closeness: 92, verdict: 'Juicy pink pepper, Turkish rose jam, and deep oud wood matching Initio Atomic Rose.' }
    ]
  },
  {
    ogHouse: /Initio/i,
    ogNames: [/Musk Therapy|Paragon/i],
    dupes: [
      { pat: /vintage radio|white cloud|musk aura/i, closeness: 90, verdict: 'Creamy white sandalwood, Palo Santo, or luminous white musk matching Initio.' }
    ]
  },

  // NISHANE
  {
    ogHouse: /Nishane/i,
    ogNames: [/Hacivat/i],
    dupes: [
      { pat: /not only intense|oud bleu|collector/i, closeness: 90, verdict: 'Tangy pineapple, bergamot zest, and earthy oakmoss dupe matching Nishane Hacivat.' }
    ]
  },
  {
    ogHouse: /Nishane/i,
    ogNames: [/^Ani$/i, /Ani X/i],
    dupes: [
      { pat: /spectre ghost|nasheet|elania/i, closeness: 91, verdict: 'Zingy green ginger, blackcurrant, and spiced Madagascar vanilla matching Nishane Ani.' }
    ]
  },

  // YSL, ARMANI, JPG, CHANEL, RABANNE, BVLGARI
  {
    ogHouse: /Yves Saint Laurent/i,
    ogNames: [/^Tuxedo$/i],
    dupes: [
      { pat: /winsome.*tux|black tuxedo/i, closeness: 92, verdict: 'Violet leaf, black pepper, and Bourbon patchouli vanilla dupe matching YSL Tuxedo.' }
    ]
  },
  {
    ogHouse: /Yves Saint Laurent/i,
    ogNames: [/^Y Eau de Parfum$/i, /^Y /i],
    dupes: [
      { pat: /fakhar|yeah!|odyssey mega|lattafa sheikh/i, closeness: 90, verdict: 'Crisp green apple, clary sage, and tonka fougere dupe matching YSL Y EDP.' }
    ]
  },
  {
    ogHouse: /Yves Saint Laurent/i,
    ogNames: [/Babycat/i],
    dupes: [
      { pat: /rifaaqat|valar rifaaqat|vanille/i, closeness: 93, verdict: 'Saffron suede, olibanum resin, and Bourbon vanilla dupe matching YSL Babycat.' }
    ]
  },
  {
    ogHouse: /Giorgio Armani/i,
    ogNames: [/Acqua di Gi/i],
    dupes: [
      { pat: /jorge di profumo|suqraat/i, closeness: 91, verdict: 'Sea salt, bergamot, rosemary, and smoky patchouli incense dupe matching Acqua di Gio Profumo.' }
    ]
  },
  {
    ogHouse: /Giorgio Armani/i,
    ogNames: [/Stronger With You/i],
    dupes: [
      { pat: /proud of you|your touch(?!.*oud)|your touch tobacco/i, closeness: 91, verdict: 'Glazed chestnut, pink pepper, and boozy vanilla sage dupe matching Stronger With You.' }
    ]
  },
  {
    ogHouse: /Jean Paul Gaultier/i,
    ogNames: [/Ultra Male|Le Male Le Parfum|Le Male$/i],
    dupes: [
      { pat: /glacier|9pm(?!.*rebel)|ramz silver|john gustav/i, closeness: 91, verdict: 'Candied pear, cinnamon cardamom, and warm lavender vanilla dupe matching JPG.' }
    ]
  },
  {
    ogHouse: /Jean Paul Gaultier/i,
    ogNames: [/Scandal/i],
    dupes: [
      { pat: /mandarin sky/i, closeness: 91, verdict: 'Blood orange caramel, clary sage, and roasted tonka dupe matching JPG Scandal Pour Homme.' }
    ]
  },
  {
    ogHouse: /Rabanne/i,
    ogNames: [/Invictus Victory Elixir|Invictus/i],
    dupes: [
      { pat: /invicto victorious|nitro red|hayaati(?!.*gold)/i, closeness: 90, verdict: 'Cardamom lavender incense or aquatic watermelon plum inspired by Rabanne Invictus.' }
    ]
  },
  {
    ogHouse: /Rabanne/i,
    ogNames: [/1 Million/i],
    dupes: [
      { pat: /uno million|golden elixir/i, closeness: 89, verdict: 'Blood mandarin, honeyed cinnamon leather, and warm amber matching 1 Million.' }
    ]
  },
  {
    ogHouse: /Chanel/i,
    ogNames: [/Bleu de Chanel/i],
    dupes: [
      { pat: /amber oud bleu|voyage bleu|club de nuit iconic|al nashama/i, closeness: 89, verdict: 'Grapefruit, pink pepper, ginger incense, and dry cedar matching Bleu de Chanel.' }
    ]
  },
  {
    ogHouse: /Bvlgari/i,
    ogNames: [/Tygar/i],
    dupes: [
      { pat: /theoreme|turathi blue|l'immensite|sceptre bronzite/i, closeness: 92, verdict: 'Juicy pink grapefruit, ambroxan crystal, and clean cedarwood matching Bvlgari Tygar.' }
    ]
  },

  // MAISON MARGIELA, LE LABO, BDK, BYREDO, SOSPIRO, MIND GAMES, DIPTYQUE
  {
    ogHouse: /Margiela/i,
    ogNames: [/By the Fireplace/i],
    dupes: [
      { pat: /ameer al oudh intense|camp fire|olfactory bonfire/i, closeness: 91, verdict: 'Roasted chestnut, clove smoke, and charred guaiac vanilla matching By the Fireplace.' }
    ]
  },
  {
    ogHouse: /Margiela/i,
    ogNames: [/Jazz Club/i],
    dupes: [
      { pat: /olfactory music fest|notes jazz/i, closeness: 90, verdict: 'Spiced dark rum, neroli leaf, and vanilla tobacco cocktail matching REPLICA Jazz Club.' }
    ]
  },
  {
    ogHouse: /Le Labo/i,
    ogNames: [/Santal 33/i],
    dupes: [
      { pat: /zenith santal|rich santal|santal bloom|emir rich santal/i, closeness: 91, verdict: 'Violet cardamom, crushed papyrus, and dry Australian sandalwood matching Santal 33.' }
    ]
  },
  {
    ogHouse: /Diptyque/i,
    ogNames: [/Philosykos|Tam Dao|Orph/i],
    dupes: [
      { pat: /satin blanc|tam dao|moroccan vanilla/i, closeness: 85, verdict: 'Creamy sacred sandalwood, white musk, and crisp botanical aromatics.' }
    ]
  },
  {
    ogHouse: /BDK/i,
    ogNames: [/Gris Charnel/i],
    dupes: [
      { pat: /liam grey|nasheet|grise/i, closeness: 92, verdict: 'Steamed fig, Assam black tea, cardamom, and creamy sandalwood matching Gris Charnel.' }
    ]
  },
  {
    ogHouse: /Sospiro/i,
    ogNames: [/Vibrato/i],
    dupes: [
      { pat: /theoreme|art of universe/i, closeness: 90, verdict: 'Sparkling ginger grapefruit, magnolia, and clean ambroxan woods matching Sospiro Vibrato.' }
    ]
  },
  {
    ogHouse: /Byredo/i,
    ogNames: [/Bal d'Afrique|Mojave Ghost|Gypsy Water/i],
    dupes: [
      { pat: /african drummer|vanilla clouds|white cloud/i, closeness: 86, verdict: 'Sunlit marigold citrus, whipped vetiver, and airy cedar musk inspired by Byredo.' }
    ]
  },
  {
    ogHouse: /Clive Christian/i,
    ogNames: [/Blonde Amber|Amberwood|1872/i],
    dupes: [
      { pat: /ministry of oud amber oud|amberley amoroso|amber oud private|golden elixir/i, closeness: 88, verdict: 'Golden dried fruits, smoked ambergris, and spiced rum resin inspired by Clive Christian.' }
    ]
  },
  {
    ogHouse: /Mind Games/i,
    ogNames: [/Blockade|Queening|French Defense/i],
    dupes: [
      { pat: /mango jugoso|go mango|mango punch/i, closeness: 88, verdict: 'Ripe green mango peel, pink pepper, and smoky oud suede dupe inspired by Mind Games Blockade.' }
    ]
  }
];

let newlyLinked = 0;
const candidateBottles = catalog.filter(
  (f) => f.category === 'me-dupe' || f.category === 'mykonos' || f.category === 'velixir'
);

for (const item of candidateBottles) {
  if (item.ogId && byId.has(item.ogId)) continue;

  for (const rule of DUPE_RULES) {
    const matchedDupe = rule.dupes.find((d) => d.pat.test(item.name));
    if (!matchedDupe) continue;
    const og = findOg(rule.ogHouse, rule.ogNames);
    if (!og) continue;

    item.ogId = og.id;
    item.closeness = item.closeness || matchedDupe.closeness;
    item.closenessStages = item.closenessStages || {
      opening: Math.max(76, item.closeness - 2),
      heart: item.closeness,
      drydown: Math.min(96, item.closeness + 1)
    };
    item.verdict = item.verdict || matchedDupe.verdict;
    newlyLinked++;
    break;
  }
}

fs.writeFileSync(CATALOG_PATH, JSON.stringify(catalog), 'utf8');

const linked = catalog.filter((f) => f.ogId && byId.has(f.ogId));
const coveredOgSet = new Set(linked.map((f) => f.ogId));
const byOgHouse = {};
for (const o of ogs) {
  byOgHouse[o.house] = byOgHouse[o.house] || { total: 0, directDupes: 0 };
  byOgHouse[o.house].total++;
  if (coveredOgSet.has(o.id)) byOgHouse[o.house].directDupes++;
}
const zeroBroken = catalog.filter((f) => f.ogId && !byId.has(f.ogId)).length;
const zeroMissingImg = catalog.filter((f) => !f.image).length;

console.log(JSON.stringify({ total: catalog.length, newlyLinked, totalLinkedDupes: linked.length, coveredOgs: coveredOgSet.size, zeroBroken, zeroMissingImg }, null, 2));
console.log(JSON.stringify(byOgHouse, null, 2));
