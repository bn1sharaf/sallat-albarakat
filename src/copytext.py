# Owner's copy edits (2026-11-30). Each (old, new) must exist exactly once or more.
R = [
    # "five" -> "several", since more brands may join
    ("hk4:'Five brands. One group.'", "hk4:'Many brands. One group.'"),
    ("po_t:'Five brands. One group.'", "po_t:'Many brands. One group.'"),
    ("br_t:'Five worlds. <em>One table.</em>'", "br_t:'Many worlds. <em>One table.</em>'"),
    ("behind five food brands, each with its own world.", "behind a family of food brands, each with its own world."),
    ("hk4:'خمس علامات. مجموعة واحدة.'", "hk4:'عدة علامات. مجموعة واحدة.'"),
    ("po_t:'خمس علامات. مجموعة واحدة.'", "po_t:'عدة علامات. مجموعة واحدة.'"),
    ("br_t:'خمسة عوالم. <em>سفرة واحدة.</em>'", "br_t:'عوالم متعددة. <em>سفرة واحدة.</em>'"),
    ("تقف خلف خمس علامات غذائية،", "تقف خلف عدة علامات غذائية،"),
    ('aria-label="Sallat Albarakat: one basket, five food brands"', 'aria-label="Sallat Albarakat: one basket, many food brands"'),
    # Pizza Inn
    ("b0d:'بيت بيتزا جريء ونوستالجي، معروف ببيتزا سخية وشخصية يعرفها الجميع.'",
     "b0d:'حكاية من الطعم والذكريات بنكهة أمريكية أصيلة، وعجينة مميزة، وإضافات غنية، وطعم يجمع الأجيال.'"),
    ("b0d:'A bold, nostalgic pizza house, loved for generous pies and a character everyone knows.'",
     "b0d:'A story of taste and memories with an authentic American flavor, a signature dough, rich toppings and a taste that brings generations together.'"),
    # Mr Charc
    ("b1d:'شبابي وجريء وحضري. برجر سماش عصيري على البريوش يقدَّم بشخصية.'",
     "b1d:'سماش برجر بعصارة غنية، محضّر على خبز البريوش الطري، بنكهات قوية وشخصية مختلفة. تجربة برجر تكسر الروتين وتترك بصمتها من أول قضمة.'"),
    ("b1d:'Young, loud and urban. Juicy smash burgers on brioche, served with attitude.'",
     "b1d:'Rich, juicy smash burgers on soft brioche, with bold flavors and a different personality. A burger experience that breaks the routine and leaves its mark from the first bite.'"),
    # Nashmiya
    ("b2d:'علامة محلية بدفء ونقوش وتقاليد كنافة نفتخر بها.'",
     "b2d:'علامة تستلهم روح الضيافة والتراث، وتقدم الكنافة والحلويات بنكهة أصيلة ولمسة عصرية. من تفاصيلنا الشعبية إلى لحظاتنا الحلوة.'"),
    ("b2d:'A local food brand with warmth, pattern and a proud kanafeh tradition.'",
     "b2d:'A brand inspired by the spirit of hospitality and heritage, serving kanafeh and sweets with an authentic flavor and a modern touch. From our traditional details to our sweetest moments.'"),
    # Dr Pasta
    ("b3t:'التشخيص: جوع حاد. العلاج: جرعة باستا.'", "b3t:'المزاج الإيطالي مع طعم ما يتقاوم.'"),
    ("b3d:'باستا بروح إيطالية وخفة ظل، في أطباق تتمنى تحتفظ فيها.'",
     "b3d:'باستا غنية بالنكهات، وأطباق مليانة تفاصيل، بروح عصرية وشخصية مرحة. في د. باستا، كل طبق له مزاجه، وكل لقمة تستاهل.'"),
    ("b3t:'Diagnosis: hunger. Prescription: pasta.'", "b3t:'The Italian mood, with a taste you can\\'t resist.'"),
    ("b3d:'Italian-inspired pasta with a playful bedside manner, served in bowls you will want to keep.'",
     "b3d:'Pasta rich in flavor, dishes full of detail, with a modern spirit and a playful personality. At Dr Pasta, every dish has its mood and every bite is worth it.'"),
    # Les Jours
    ("b4t:'كيك وتارت بروح الفن.'", "b4t:'تفاصيل فرنسية، ومذاق يستحق الاحتفاء.'"),
    ("b4d:'حلويات راقية تُقدَّم كقطع فنية صغيرة بنكهة باريسية.'",
     "b4d:'حلويات راقية تُحضّر بحرفية ولمسات فنية، تجمع بين جمال التقديم وروعة المذاق. مستوحاة من الذوق الفرنسي، لتجعل من كل قطعة لحظة استثنائية.'"),
    ("b4t:'Cakes and tarts, made like art.'", "b4t:'French details, and a taste worth celebrating.'"),
    ("b4d:'Refined desserts presented as small works of art, wrapped in a Parisian dream.'",
     "b4d:'Refined desserts crafted with skill and artistic touches, uniting beautiful presentation with wonderful taste. Inspired by French taste, to make every piece an exceptional moment.'"),
    # About statement
    ("ab_l:'نبني وندير علامات غذائية يرجع لها الناس، من بيت بيتزا جذوره من 1958 إلى كيك وتارت بلمسة فنية.'",
     "ab_l:'نجمع تحت مظلتنا علامات غذائية متنوعة، لكل منها هويتها ونكهتها الخاصة، يجمعها الشغف بالجودة وصناعة تجارب تستحق التكرار.'"),
    ("ab_l:'Sallat Albarakat builds and runs food brands that people return to, from a pizza house with roots in 1958 to artful cakes and tarts.'",
     "ab_l:'Under our umbrella we bring together a variety of food brands, each with its own identity and flavor, united by a passion for quality and for creating experiences worth repeating.'"),
    # Nashmiya name shown as its official wordmark
    ("b2n:'Nashmiya'", "b2n:'<img class=\"wm\" src=\"assets/nashmiya-logo.png\" alt=\"Nashmiya\">'"),
    ("b2n:'نشمية'", "b2n:'<img class=\"wm\" src=\"assets/nashmiya-logo.png\" alt=\"نشمية\">'"),
]


def apply(html):
    for a, b in R:
        assert a in html, a
        html = html.replace(a, b)
    return html
