// Fiches explicatives : ce qui s'affiche quand on touche un élément du globe.
export const EXPLAIN = {
  isobar: { kind: 'Pression', t: 'Isobare', p: [
    'Ligne qui relie les points de même pression ramenée au niveau de la mer. Elles sont tracées tous les 4 hPa, en gras tous les 20 hPa.',
    'Plus les isobares sont serrées, plus le vent est fort. Dans l\'hémisphère Nord, le vent souffle presque parallèlement aux isobares en laissant les basses pressions à sa gauche (loi de Buys-Ballot). Près du sol, le frottement le fait dévier d\'environ 20 à 30° vers les basses pressions.'] },
  D: { kind: 'Centre d\'action', t: 'Dépression (D)', p: [
    'Minimum de pression. L\'air converge près du sol en tournant dans le sens inverse des aiguilles d\'une montre (hémisphère Nord), puis s\'élève : il se refroidit, condense et forme des nuages.',
    'Temps associé : ciel couvert, précipitations, vent fort, plafonds bas. Les fronts partent du centre de la dépression.'],
    temsi: 'la lettre D (ou L) avec la valeur au centre, et une flèche pour le déplacement prévu.' },
  A: { kind: 'Centre d\'action', t: 'Anticyclone (A)', p: [
    'Maximum de pression. L\'air descend lentement (subsidence) et diverge près du sol en tournant dans le sens des aiguilles d\'une montre (hémisphère Nord).',
    'L\'air qui descend se réchauffe et s\'assèche : temps généralement calme et peu nuageux, mais brumes, brouillards ou stratus possibles en hiver sous l\'inversion.'],
    temsi: 'la lettre A (ou H) avec la valeur au centre.' },
  cold: { kind: 'Front', t: 'Front froid', p: [
    'Limite où l\'air froid remplace l\'air chaud. L\'air froid, plus dense, s\'enfonce comme un coin sous l\'air chaud et le soulève brutalement : pente raide, environ 1/50 à 1/100.',
    'Temps associé : ligne de cumulonimbus, averses fortes, orages, grêle, rafales, turbulence et givrage forts. Après le passage : vent qui tourne (vers l\'ouest ou le nord-ouest), baisse de température, éclaircies et cumulus.'],
    temsi: 'ligne bleue avec des triangles tournés vers l\'air chaud (sens du déplacement).' },
  warm: { kind: 'Front', t: 'Front chaud', p: [
    'Limite où l\'air chaud remplace l\'air froid. L\'air chaud, plus léger, glisse lentement au-dessus de l\'air froid : pente faible, environ 1/150 à 1/200.',
    'Temps associé, de loin en près : cirrus et cirrostratus (jusqu\'à 1 000 km en avant), altostratus, puis nimbostratus avec pluie continue, plafonds bas et visibilité réduite. Givrage possible au-dessus de l\'iso 0 °C.'],
    temsi: 'ligne rouge avec des demi-cercles tournés vers l\'air froid.' },
  occl: { kind: 'Front', t: 'Occlusion', p: [
    'Le front froid, plus rapide, a rattrapé le front chaud et soulevé tout l\'air chaud du secteur chaud. La perturbation est dans sa phase de maturité, puis de comblement.',
    'Temps associé : mélange des deux fronts, nimbostratus et cumulonimbus noyés possibles, pluie durable près du centre de la dépression.'],
    temsi: 'ligne violette avec triangles et demi-cercles alternés du même côté.' },
  surfWarm: { kind: 'Surface frontale', t: 'Surface du front chaud', p: [
    'C\'est la frontière en 3D entre l\'air chaud (au-dessus) et l\'air froid (en dessous). Au sol, elle coupe la carte le long du front chaud.',
    'Sa pente est faible (environ 1/150) : à 600 km en avant du front, elle n\'est qu\'à environ 4 km d\'altitude. C\'est pour cela que les nuages du front chaud s\'annoncent très en avant.'] },
  surfCold: { kind: 'Surface frontale', t: 'Surface du front froid', p: [
    'Frontière en 3D entre l\'air froid (en dessous, derrière le front) et l\'air chaud qu\'il soulève.',
    'Sa pente est raide (environ 1/50) : la zone nuageuse est étroite, mais très active, avec des cumulonimbus.'] },
  jetPol: { kind: 'Altitude', t: 'Jet polaire', p: [
    'Tube de vent très fort (souvent 100 à 200 kt) vers le FL300–FL350, juste sous la tropopause, au-dessus du front polaire. Il naît du fort contraste de température entre l\'air polaire et l\'air tropical (vent thermique).',
    'Pour un vol : gain de temps vers l\'est, perte vers l\'ouest. Turbulence en air clair (CAT) sur ses bords, surtout côté froid et dans les virages du jet.'],
    temsi: 'sur la TEMSI EUROC et les WINTEM, flèche épaisse avec la vitesse maximale et le niveau du cœur (par exemple FL340, 150 kt).' },
  jetSub: { kind: 'Altitude', t: 'Jet subtropical', p: [
    'Jet plus régulier, vers 25–30° de latitude et vers le FL390, à la limite de la cellule de Hadley.',
    'Il est plus haut que le jet polaire car la tropopause est plus haute dans les régions chaudes.'] },
  z500: { kind: 'Altitude', t: 'Surface 500 hPa : creux et dorsales', p: [
    'Cette nappe est la surface où la pression vaut 500 hPa, vers 5 500 m (FL180). Son altitude dépend de la température de l\'air en dessous : elle est basse dans l\'air froid et haute dans l\'air chaud. Le relief est accentué 4 fois.',
    'Les vallées sont des <b>thalwegs</b> (creux d\'altitude, air froid, temps instable à l\'avant). Les crêtes sont des <b>dorsales</b> (air chaud, beau temps). Les lignes tracées dessus sont des isohypses : le vent d\'altitude les suit, d\'autant plus fort qu\'elles sont serrées.'] },
  prel: { kind: 'Pression', t: 'Pression au sol en relief', p: [
    'Ici, c\'est la pression au niveau de la mer qui sert de hauteur : les dépressions forment des entonnoirs et les anticyclones des bosses. Ce n\'est pas une surface réelle, c\'est une aide pour « voir » le champ de pression.',
    'Le vent tourne autour des entonnoirs (sens inverse des aiguilles d\'une montre dans l\'hémisphère Nord) et descend légèrement vers le fond près du sol.'] },
  cells: { kind: 'Circulation générale', t: 'Les trois cellules', p: [
    '<b>Hadley</b> (0–30°) : l\'air monte à l\'équateur, part vers les pôles en altitude, redescend vers 30° (anticyclones subtropicaux) et revient vers l\'équateur au sol : ce sont les alizés.',
    '<b>Ferrel</b> (30–60°) : cellule entraînée, avec des vents d\'ouest au sol. <b>Polaire</b> (60–90°) : l\'air froid descend au pôle et repart vers 60°, où il rencontre l\'air tempéré au front polaire.'] },
  itcz: { kind: 'Circulation générale', t: 'ZCIT', p: [
    'Zone de convergence intertropicale : les alizés des deux hémisphères s\'y rencontrent et l\'air monte. On y trouve des amas de cumulonimbus très hauts (jusqu\'au FL500), souvent noyés.',
    'Elle suit le Soleil avec retard : plus au nord en été boréal, plus au sud en hiver.'] },
  spread: { kind: 'Prévision', t: 'Dispersion des modèles', p: [
    'Chaque croix est la position de la dépression prévue par un modèle, avec sa pression au centre. Plus les croix sont écartées, plus la prévision est incertaine.',
    'L\'écart grandit avec l\'échéance. Les prévisionnistes comparent les modèles et les ensembles avant de produire les cartes.'] },
  arome: { kind: 'Prévision', t: 'Domaine AROME', p: [
    'AROME est le modèle à maille fine de Météo-France (1,3 km). Il ne couvre que la France et l\'Europe de l\'Ouest, jusqu\'à environ 48 h.',
    'Il voit mieux les orages, le relief et les phénomènes locaux. Ailleurs, on utilise un modèle global comme ARPEGE.'] },
  cloud_CB: { kind: 'Nuage · tours qui bouillonnent, éclairs, averse', t: 'Cumulonimbus (CB)', p: [
    'Nuage d\'orage à fort développement vertical, de la base (souvent FL020–FL050) jusqu\'à la tropopause, où il s\'étale en enclume.',
    'Dangers : turbulence et givrage forts, grêle, foudre, rafales, cisaillement. À contourner largement (20 NM recommandés).'],
    temsi: 'CB ISOL, OCNL, FRQ ou EMBD (noyés) avec base et sommet, par exemple CB 020/380, et le symbole orage.' },
  cloud_CU: { kind: 'Nuage · bourgeonne', t: 'Cumulus (CU)', p: [
    'Nuage de convection en « chou-fleur », né d\'une bulle d\'air chaud qui monte. Base plate au niveau de condensation, sommet qui bourgeonne.',
    'Turbulence légère à modérée dessous et dedans. Un cumulus qui grossit (TCU, cumulus congestus) peut devenir cumulonimbus.'],
    temsi: 'CU ou TCU avec base et sommet.' },
  cloud_NS: { kind: 'Nuage · dérive avec une pluie continue', t: 'Nimbostratus (NS)', p: [
    'Couche épaisse et sombre, typique de l\'approche immédiate du front chaud ou du centre d\'une dépression. Elle peut s\'étendre du FL010 à plus du FL150.',
    'Pluie ou neige continue, plafonds bas, givrage modéré au-dessus de l\'isotherme 0 °C.'],
    temsi: 'NS avec base et sommet, et le symbole pluie continue.' },
  cloud_AS: { kind: 'Nuage · voile qui glisse', t: 'Altostratus (AS)', p: [
    'Voile grisâtre de l\'étage moyen (FL080–FL200) qui laisse deviner le Soleil « comme à travers un verre dépoli ». Il précède le nimbostratus du front chaud.',
    'Givrage faible à modéré possible, peu de turbulence.'],
    temsi: 'AS avec base et sommet.' },
  cloud_CI: { kind: 'Nuage · filaments qui filent', t: 'Cirrus et cirrostratus (CI, CS)', p: [
    'Nuages de glace de l\'étage supérieur (FL250 et plus), en filaments étirés par le vent fort d\'altitude.',
    'Ils annoncent souvent l\'arrivée d\'un front chaud 12 à 24 h plus tard. Sans danger pour le vol, sauf turbulence en air clair près du jet.'] },
  cloud_ST: { kind: 'Nuage · nappe qui respire', t: 'Stratus (ST)', p: [
    'Couche grise basse et uniforme, base souvent sous 1 000 ft, parfois au sol (brouillard).',
    'Danger : plafonds et visibilités sous les minima VFR. Fréquent dans le secteur chaud et sous les anticyclones d\'hiver.'],
    temsi: 'ST avec base et sommet, par exemple ST 003/010.' },
  cloud_SC: { kind: 'Nuage · rouleaux qui ondulent', t: 'Stratocumulus (SC)', p: [
    'Couche basse en rouleaux ou en galets, avec des trouées. Très fréquent sur les océans, au large des côtes ouest des continents.',
    'Turbulence faible, givrage possible en hiver.'],
    temsi: 'SC avec base et sommet.' },
};
