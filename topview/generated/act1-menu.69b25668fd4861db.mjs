import{yieldIfNeeded}from"../../web/runtime/load-data.36ebfa6c4287ef7a.js";(function (G) {
  'use strict';
  // Menu-only, retained vector paintings. These do not add world geometry,
  // request assets, inspect progression, or own any character interactions.
  // The broad pine crown language follows the approved environment SVGs;
  // existing artwork and the shared combat renderer are intentionally untouched.
  const variants = Object.freeze(['forest', 'river', 'cliff', 'temple', 'cave', 'dawn']);
  const layers = Object.freeze(['surface', 'underground']);
  const cache = new Map();
  const palettes = {
    forest: { sky: '#102329', horizon: '#65746a', ridge: '#29434a', mist: '#a5b1a0', land: '#172925', light: '#5a6251', pine: '#142b26', leaf: '#355143' },
    river: { sky: '#152b35', horizon: '#788984', ridge: '#304e58', mist: '#b4c5bc', land: '#1c2c2d', light: '#646d5c', pine: '#193332', leaf: '#3b5750' },
    cliff: { sky: '#101f2b', horizon: '#5b757b', ridge: '#263e4d', mist: '#a1b4b2', land: '#1c2930', light: '#69716b', pine: '#1c3231', leaf: '#47584b' },
    temple: { sky: '#121f29', horizon: '#576e70', ridge: '#2c424c', mist: '#a5b5aa', land: '#222b2d', light: '#737263', pine: '#182d29', leaf: '#435446' },
    cave: { sky: '#101f28', horizon: '#43666d', ridge: '#223d48', mist: '#83a4a5', land: '#19262b', light: '#5b6766', pine: '#1b3031', leaf: '#384d46' },
    dawn: { sky: '#3b4551', horizon: '#c0ac87', ridge: '#526267', mist: '#d4c9ac', land: '#293536', light: '#86856b', pine: '#233d34', leaf: '#5c6a50' }
  };
  const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
  const group = (name, content, extra = '') => `<g data-art-layer="${name}" ${extra}>${content}</g>`;
  const stops = (a, b) => `<stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/>`;
  const gradient = (id, a, b, extra = '') => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1" ${extra}>${stops(a, b)}</linearGradient>`;

  // A transformed circle is geometrically an ellipse and also avoids the
  // native SVG decoder's unsupported gradient-on-ellipse paint path.
  const glow = (x, y, rx, ry, id, extra = '') => `<g transform="translate(${x} ${y}) scale(1 ${ry / rx})" ${extra}><circle r="${rx}" fill="url(#${id})"/></g>`;

  function pine(x, y, scale, p, flip = false) {
    // One rooted trunk, three expressive branches, four broad needle masses.
    return `<g transform="translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})">` +
      path('M-27 5L-3-63 12-151 2-241 30-327 15-406 30-455 43-455 35-404 51-326 24-237 34-153 18-62 48 5 11-3 1-25-12 5Z M19-242L-61-278-122-284-152-309-146-318-113-299-55-299 32-267Z M31-331L88-371 157-386 190-414 199-410 167-371 95-355 26-309Z M31-407L-31-423-72-452-64-459-25-438 34-430Z', '#172324') +
      path('M6-13L14-65 25-150 16-241 40-326 25-403 33-441 31-404 46-326 22-239 30-151 14-62 32-3Z', p.light) +
      `<g data-rest-motion="pine-crown" data-rest-phase="${x / 240}">` +
      path('M-161-320C-183-335-155-352-129-342-113-366-80-369-60-357-35-377-1-366 11-350 36-363 64-341 70-323 46-311 21-311-2-320-26-306-50-315-66-320-87-309-111-318-123-327-143-319-153-322-161-320Z M-91-463C-98-480-79-489-62-483-45-504-17-503 0-489 16-505 43-494 54-481 74-486 95-469 99-454 77-445 59-452 46-458 21-448 1-455-13-463-39-453-62-462-91-463Z M67-387C49-401 74-417 97-408 115-431 143-435 163-423 182-440 212-435 225-420 249-426 272-408 268-396 249-382 230-388 213-393 193-380 169-386 153-390 128-373 105-383 90-388 80-382 74-385 67-387Z M-53-277C-73-294-51-310-29-300-11-318 8-319 26-307 41-317 65-306 71-293 53-280 34-282 19-286-2-275-29-285-53-277Z', p.pine) +
      path('M-157-337Q-143-349-129-342C-112-364-81-367-60-357Q-29-374-7-357L-28-347-61-348-89-339-115-338-133-330Z M-79-479L-61-483C-43-502-18-500 0-489Q22-500 43-484L20-478-4-480-24-472-50-476-65-469Z M76-405L97-408Q126-438 156-424C179-437 204-432 216-420L186 -416 166 -404 141 -407 117 -397 94 -397Z', p.leaf) + '</g></g>';
  }
  function rock(x, y, scale, p) {
    return `<g transform="translate(${x} ${y}) scale(${scale})">` +
      path('M-94 2L-78-40-45-60-18-99 24-108 64-88 77-56 103-38 110 2 45 11-17 5-65 11Z', '#233239') +
      path('M-78-40L-45-60-18-99 24-108 9-72-22-39-39 4-94 2Z', p.light) +
      path('M24-108L64-88 77-56 56-39 9-72Z', '#46524e') +
      path('M9-72L56-39 45 11-17 5-39 4-22-39Z', '#384440') +
      path('M-82-31L-65-40-52-35-66-21-87-18Z M-35-55L-20-67-9-61-22-46Z M64-30L84-29 96-15 70-17Z', p.pine) + '</g>';
  }
  function shelter(kind, p) {
    if (kind === 'cave') return group('cave-refuge',
      path('M178 624L189 464 397 477 420 629Z', '#26363b') +
      path('M306 471L397 477 420 629 321 629Z', '#162932') +
      path('M144 466Q182 475 207 450L266 415 329 429 398 466 445 472 433 493 382 484 198 482 150 487Z', '#16262e') +
      path('M163 470L207 450 266 415 329 429 398 466 424 473 381 466 325 442 268 429 210 461Z', '#4b5757') +
      path('M206 488H218V626H206Z M309 486H323V630H309Z M392 491H404V630H392Z M207 486H406V495H207Z', '#746650') +
      path('M245 528H282V573H245Z', '#cfab66') + path('M260 528H264V574H260Z M246 548H282V553H246Z', '#594c38') +
      path('M339 521H378V626H339Z', '#101f25') + path('M163 622H429L448 639H153Z', '#57615d'));
    const temple = kind === 'temple';
    return group(temple ? 'temple-eave-shelter' : 'wayside-shelter',
      path('M175 634L205 488 455 491 480 636Z', '#19292b') +
      path('M189 640H477L499 656H167Z', '#505b51') +
      path('M208 487H221V638H208Z M428 490H441V640H428Z M213 498H439V510H213Z', '#71674d') +
      path('M211 515L236 547 241 542 221 513Z M427 515L402 546 397 541 418 513Z', '#8f7a53') +
      path('M236 557H383V625H236Z', '#243a35') +
      path('M239 620H399V631H239Z M248 631H259V642H248Z M381 631H392V642H381Z', '#665a43') +
      path(temple ? 'M126 487Q161 498 198 474L287 423 323 402 357 421 444 474Q478 491 512 480L499 506 447 502 193 508 140 504Z' : 'M154 490L206 466 308 438 451 481 497 498 480 514 428 502 311 477 215 498 159 511Z', '#14262e') +
      path(temple ? 'M151 490L198 474 287 423 323 402 357 421 444 474 486 489 440 484 352 439 323 420 294 439 203 489Z' : 'M168 492L206 466 308 438 451 481 483 497 433 489 309 458 213 485Z', temple ? '#4b5d64' : '#626651') +
      path(temple ? 'M195 476L286 426 323 405 359 424 439 472 350 438 322 418 296 437Z' : 'M205 467L308 438 451 481 422 479 308 449 224 477Z', temple ? '#849091' : '#8b8566') +
      path('M206 499L311 479 429 502 480 508', 'none', 'stroke="#ad9c70" stroke-opacity=".45" stroke-width="2"') +
      `<g data-rest-motion="lantern">` + path('M265 519H281V545H265Z', '#e2b767') +
      path('M261 516H285L282 520H264Z M264 544H282L279 550H267Z', '#3b3830') + '</g>');
  }
  function farLandscape(p, id, variant) {
    const dawn = variant === 'dawn';
    const sky = group('open-sky', path('M0 0H1600V900H0Z', `url(#${id}-sky)`) +
      glow(1144, dawn ? 284 : 186, 330, 275, `${id}-halo`) +
      `<circle cx="1144" cy="${dawn ? 284 : 186}" r="${dawn ? 46 : 30}" fill="${dawn ? '#e6cb97' : '#d4d4b8'}" opacity=".88"/>` +
      path('M829 212C956 197 1023 218 1133 211S1304 191 1400 214L1266 222 1191 220 1124 229 1007 226 941 219Z M152 308C270 285 341 319 458 299L527 309 419 327 361 323 269 334 223 325 125 332Z', p.mist, 'opacity=".16" data-rest-motion="cloud"'));
    const peaks = group('distant-ink-mountains',
      path('M-80 571L56 470 115 473 179 417 245 435 297 376 338 392 371 359 422 382 478 349 533 377 579 359 623 414 674 398 722 453 793 434 855 484 933 450 999 466 1072 413 1116 430 1174 370 1210 388 1260 342 1292 353 1327 315 1356 329 1394 287 1420 311 1450 299 1487 353 1547 375 1660 340V730H-80Z', p.ridge, 'opacity=".52"') +
      path('M-60 560L74 534 118 493 164 502 210 471 235 476 266 427 288 436 327 385 347 385 378 340 402 351 427 320 452 346 468 379 492 377 527 430 554 421 591 480 623 461 672 512 726 531 782 519 835 560 898 576 946 546 1001 558 1060 532 1110 547 1163 521 1229 547 1270 522 1326 551 1378 535 1445 564 1510 553 1640 576V756H-60Z', `url(#${id}-mountain)`) +
      path('M427 320L452 346 468 379 492 377 527 430 554 421 591 480 567 548 526 507 518 467 479 431 469 409 448 400 442 357Z M347 385L378 340 402 351 382 399 360 416 347 456 319 476 328 436Z M266 427L288 436 274 476 232 520 208 573 186 583 212 526Z', `url(#${id}-granite)`) +
      path('M427 320L414 388 433 453 456 499 482 589 519 639 486 574 470 494 447 452 436 390Z M327 385L310 448 288 468 270 540 245 574 250 540 273 459 302 426Z', '#162c34', 'opacity=".28"') +
      path('M1050 553L1126 485 1170 479 1206 444 1244 454 1292 414 1321 434 1358 420 1406 467 1445 456 1495 500 1550 488 1635 517V700H1030Z', p.ridge, 'opacity=".65"'));
    const mist = group('valley-mist',
      path('M-30 542C217 507 270 570 466 549S812 566 1017 547 1390 493 1630 551V720H-30Z', `url(#${id}-mist)`) +
      path('M119 588C338 564 446 590 602 569C727 550 796 565 875 576 710 580 679 604 515 600S291 592 119 606Z M817 618C1013 586 1149 620 1284 583 1365 562 1434 579 1492 585 1377 592 1355 614 1265 619L1137 632 963 628Z', p.mist, 'opacity=".12"'), 'data-rest-motion="mist"');
    return sky + peaks + mist;
  }
  function cavernBackdrop(p, id) {
    return group('subterranean-depth',
      path('M0 0H1600V900H0Z', `url(#${id}-sky)`) +
      path('M0 0H1600V591L1496 572 1435 594 1317 550 1269 503 1237 430 1181 395 1100 267 1010 299 961 244 870 257 803 183 710 201 626 142 531 173 470 140 364 203 301 172 187 237 139 399 93 443 40 535 0 552Z', '#21363f') +
      path('M0 0H1600V401L1517 348 1486 291 1401 263 1353 186 1223 174 1161 108 1036 153 973 125 861 179 755 106 644 93 527 124 415 91 273 145 202 118 100 213 56 383 0 422Z', '#182c35') +
      path('M117 577L170 463 206 439 217 362 254 325 284 421 319 449 345 567Z M1206 625L1244 567 1250 501 1286 469 1319 485 1339 570 1392 604 1415 652Z', '#304952') +
      path('M206 439L217 362 254 325 242 419 224 450 210 524 181 553Z M1286 469L1319 485 1339 570 1318 560 1303 506 1280 507Z', '#556c6b', 'opacity=".32"') +
      path('M-20 560C237 554 427 619 678 589S1240 542 1630 596V747H-20Z', `url(#${id}-mist)`, 'data-rest-motion="mist"'), 'data-rest-backdrop="cavern"') + cavernEnclosure(p, id);
  }
  function cavernEnclosure(p, id) {
    return group('cavern-enclosure',
      path('M0 0H1600V204L1493 180 1374 209 1312 267 1249 280 1187 362 1135 403 1130 456 1077 504 1046 571 1009 581 946 593 901 566 861 493 787 442 739 351 657 325 595 260 499 244 407 188 351 208 289 278 253 385 232 460 270 558 301 600 282 677 168 703H0Z', '#14252d') +
      path('M0 0H1600V83L1451 94 1325 140 1235 143 1156 191 1091 275 1041 303 1029 373 968 423 943 471 899 451 861 394 792 363 744 286 669 259 607 205 515 194 443 148 341 156 286 207 243 246 220 353 188 388 163 497 199 578 172 653 104 680H0Z', '#20343d') +
      path('M0 0H951L809 43 664 27 589 80 443 105 341 156 286 207 243 246 220 353 188 388 163 497 128 486 139 372 179 302 187 236 264 163 352 124 389 76 477 43 0 87Z', '#3d5054') +
      path('M1559 105L1451 94 1325 140 1235 143 1156 191 1091 275 1041 303 1029 373 968 423 943 471 967 357 1005 314 1022 237 1109 164 1179 126 1289 105 1359 58 1468 62Z', '#39545a') +
      path('M395 126L430 199 460 214 477 257 502 246 518 194Z M686 259L719 331 739 351 742 294Z M1291 248L1274 320 1249 353 1249 280Z', '#1a2c35') +
      glow(1085, 586, 330, 110, `${id}-halo`, 'opacity=".42"'));
  }
  function placeLandscape(variant, p, id, underground = false) {
    if (variant === 'river') return group('river-reach',
      path('M552 570C704 555 790 573 957 552S1350 545 1610 571V750H362Z', `url(#${id}-water)`) +
      path('M633 594C765 582 860 599 1000 578M770 622C923 608 1022 625 1187 603M1005 659C1176 637 1310 656 1521 623M1202 580L1338 576M427 675L593 662', 'none', 'stroke="#b0beb0" stroke-width="2" opacity=".29" data-rest-motion="ripples"') +
      path('M963 618L991 601 1026 601 1047 581 1069 595 1089 608 1122 615 1084 627 1012 627Z M1207 624L1229 604 1250 595 1271 602 1290 616 1331 622 1349 634 1271 638Z', '#334944') +
      path('M1026 601L1047 581 1069 595 1056 596 1045 591 1034 605Z M1229 604L1250 595 1271 602 1257 605 1249 600Z', '#7e8c7a', 'opacity=".53"') +
      path('M1004 567L1111 547 1203 551 1280 579 1270 596 1209 576 1113 565 1015 585Z', '#334344') +
      path('M1041 572L1055 571 1054 600 1040 603Z M1234 579L1249 585 1248 613 1233 608Z', '#263c40') +
      path('M-20 679L42 615 87 618 138 588 198 599 251 575 286 604 348 623 409 649 480 656 454 710H-20Z', '#253d37') +
      (underground ? rock(224, 654, 1.03, p) : pine(226, 665, .76, p)) + rock(352, 683, .6, p) + shelter('river', p));
    if (variant === 'cliff') return group('granite-lee',
      path('M-40 159L88 118 155 144 210 206 236 291 292 328 315 393 359 416 395 499 453 555 450 674 248 714-40 706Z', '#203239') +
      path('M88 118L155 144 210 206 236 291 215 323 193 281 159 249 151 204 111 196 96 162Z M292 328L315 393 359 416 395 499 364 522 328 472 318 430 289 407 274 361Z M-40 159L88 118 62 201 21 246-13 355-40 388Z', '#5b6966') +
      path('M151 204L159 249 193 281 215 323 200 406 223 452 259 481 275 557 228 626 210 541 164 480 147 367 124 318Z', '#30464a') +
      path('M-40 641L41 607 129 620 179 590 269 618 304 659 438 662 460 698 111 718-40 704Z', '#2b393a') +
      pine(151, 638, .70, p, true) + rock(341, 684, .75, p) +
      path('M1115 584L1150 535 1168 518 1188 478 1202 442 1227 427 1243 442 1254 479 1280 509 1294 557 1324 583V671H1105Z', '#38505a', 'opacity=".62"') +
      path('M1243 442L1254 479 1280 509 1294 557 1271 537 1251 518 1242 489 1227 481Z', '#728078', 'opacity=".45"') +
      shelter('cliff', p));
    if (variant === 'temple') return group('temple-court',
      path('M-20 637H447L501 664 710 679 717 693H-20Z', '#394449') +
      path('M-20 639H447L472 651H-20Z', '#8a8872', 'opacity=".45"') +
      path('M25 441L152 454 165 631H18Z', '#32403d') +
      path('M-30 439L15 412 136 416 196 453 180 470 108 455 12 452-30 460Z', '#1e3139') +
      path('M-16 440L15 412 136 416 179 444 134 432 16 426Z', '#6a7674') +
      path('M2 453H14V640H2Z M124 455H140V640H124Z M11 522H125V530H11Z', '#786952') +
      (underground ? rock(484, 647, .87, p) : pine(474, 651, .74, p, true)) + shelter('temple', p) +
      path('M1149 666L1170 655 1176 588 1198 589 1204 655 1225 666Z M1163 586L1170 564 1203 564 1211 586Z M1151 562L1188 540 1224 562Z', '#536063') +
      path('M1180 574H1195V583H1180Z', '#e3bd73') +
      path('M1188 540L1224 562 1208 561 1186 551 1167 560 1151 562Z', '#879087'));
    if (variant === 'cave') return shelter('cave', p) + rock(438, 676, .77, p) + rock(1137, 665, .38, p);
    return group(variant === 'dawn' ? 'morning-pine-bank' : 'sheltered-pine-grove',
      path('M-40 671L25 637 95 629 148 583 204 597 252 576 329 609 365 637 431 635 492 673 438 722H-40Z', '#24382f') +
      pine(173, 685, 1.07, p) + pine(398, 658, .58, p, true) +
      rock(349, 691, .85, p) + shelter('forest', p) +
      path('M1164 671L1211 642 1256 644 1308 610 1354 629 1398 605 1442 641 1521 618 1630 646V750H1146Z', '#233934') +
      pine(1539, 698, .70, p, true) + rock(1225, 690, .44, p));
  }
  function campGround(p, id) {
    return group('continuous-travelling-ground',
      path('M-40 731C143 685 266 684 418 698S644 682 778 689 1016 692 1146 710 1421 678 1640 693V930H-40Z', `url(#${id}-ground)`) +
      path('M-40 753C135 707 255 711 414 731S653 710 797 714 1020 746 1168 740 1433 695 1640 710L1640 753C1421 730 1330 761 1187 779S1009 786 884 780 723 771 622 781 436 779 285 753 104 749-40 802Z', '#767865', 'opacity=".17"') +
      path('M-30 770C116 728 239 732 389 749S650 731 792 741 1015 775 1155 767 1434 720 1631 729', 'none', 'stroke="#b0a787" stroke-width="2" opacity=".15"') +
      group('fire-ground-light', glow(800, 758, 300, 103, `${id}-fire-ground`), 'data-rest-motion="fire-ground"') +
      path('M-30 847L60 826 117 835 167 821 228 839 289 830 352 851 428 854 469 870 565 864 634 886 737 882 817 909H-30Z M1082 906L1114 871 1197 854 1248 861 1304 835 1360 838 1415 813 1486 821 1533 801 1630 815V930Z', '#111f23') +
      path('M-18 851L-5 806 2 831 20 799 11 842 31 826 26 849Z M132 834L146 798 146 825 161 806 156 837Z M1472 823L1468 782 1480 802 1499 760 1493 807 1525 786 1512 814Z M1260 857L1273 830 1271 851 1290 831 1284 856Z', '#132626') +
      group('wind-stirred-grass-left',path('M107 830q-11-44-34-61 28 9 43 51 1-45 20-67-10 32-8 70 17-23 37-29-18 16-25 36z','#52604d','opacity=".56"'),'data-rest-motion="grass" data-rest-phase=".2"') +
      group('wind-stirred-grass-right',path('M1450 817q-9-34-29-52 26 11 40 44 4-42 28-62-17 30-17 65 18-17 40-17-23 9-31 26z','#5c6953','opacity=".45"'),'data-rest-motion="grass" data-rest-phase="1.9"') +
      rock(71, 860, .94, {...p, light:'#45504a'}) + rock(1502, 855, .76, {...p, light:'#414d48'}) +
      path('M377 793L403 790 414 800 405 807 376 805 367 800Z M1157 805L1182 799 1192 807 1185 815 1155 814Z M654 831L669 828 679 834 669 839 650 836Z', '#5d6254', 'opacity=".44"'));
  }
  function campProps(id) {
    return group('resting-circle',
      `<ellipse cx="565" cy="768" rx="101" ry="15" fill="#0b171b" opacity=".6"/><ellipse cx="1044" cy="772" rx="103" ry="15" fill="#0b171b" opacity=".6"/>` +
      path('M468 750L627 739 635 759 480 772Z', '#302d24') +
      path('M468 750L627 739 623 747 482 760Z', '#776a49') +
      path('M480 755L492 756 497 770 485 773Z M610 749L621 750 626 763 615 765Z', '#473e2c') +
      path('M957 751L1128 763 1126 780 955 768Z', '#352c25') +
      path('M957 751L1128 763 1123 770 961 760Z', '#817052') +
      path('M969 764L981 764 980 777 968 776Z M1102 773L1115 774 1112 786 1100 785Z', '#473d2e') +
      `<ellipse cx="800" cy="766" rx="95" ry="24" fill="#0c171a" opacity=".7"/><ellipse cx="800" cy="759" rx="83" ry="24" fill="#af6733" opacity=".22"/>` +
      path('M738 754L749 744 770 746 777 757 760 765 743 763Z M822 749L835 741 851 746 860 758 852 765 834 764Z M756 765L770 757 786 763 789 774 774 780 758 775Z M804 766L819 757 836 764 838 776 822 782 807 778Z', '#5c5a4b') +
      path('M739 754L749 744 770 746 764 752 750 752Z M823 749L835 741 851 746 848 751 835 748Z M757 765L770 757 786 763 778 766 768 765Z M805 766L819 757 836 764 828 768 815 765Z', '#a08a60') +
      path('M766 743L776 736 834 756 829 766Z M769 759L824 735 834 740 779 770Z', '#3c2d23') +
      path('M775 740L830 757M778 761L828 738', 'none', 'stroke="#bd7f44" stroke-width="3" opacity=".7"') +
      group('fire-air-light', glow(800, 737, 93, 111, `${id}-fire-halo`), 'data-rest-motion="fire-halo"') +
      group('campfire',
        path('M778 754C755 729 778 718 777 698 786 710 788 709 790 696 793 685 805 679 803 663 823 681 808 697 821 709 828 717 831 724 827 735 840 725 831 720 836 709 852 734 828 757 811 758Z', '#c47736', 'class="journey-flame-outer" data-rest-motion="flame-outer"') +
        path('M783 751C773 738 788 727 790 714 793 720 798 723 799 709 800 699 807 696 808 686 818 706 804 713 817 726 827 736 818 752 808 756Z', '#edb55f', 'class="journey-flame-inner" data-rest-motion="flame-inner"') +
        path('M795 752C786 740 803 733 802 722 817 735 815 747 805 756Z', '#f5d59a', 'data-rest-motion="flame-core"') +
        path('M801 713L804 708 805 714 803 718Z', '#d6a86a', 'opacity=".6" data-rest-motion="ember" data-rest-phase="0"') +
        path('M821 715L824 711 825 716 823 720Z', '#d6a86a', 'opacity=".6" data-rest-motion="ember" data-rest-phase=".37"') +
        path('M780 727L782 724 783 728 781 731Z', '#d6a86a', 'opacity=".6" data-rest-motion="ember" data-rest-phase=".71"'))) +
      group('wayfinding-signpost',
        `<ellipse cx="1384" cy="769" rx="77" ry="15" fill="#0c171b" opacity=".56"/>` +
        path('M1371 587L1389 585 1384 766 1372 778 1365 768Z', '#3b3226') +
        path('M1371 587L1377 587 1375 769 1371 774 1368 766Z', '#8d7750') +
        path('M1307 605L1437 596 1477 621 1441 650 1301 655 1306 633 1301 617Z', '#3d382b') +
        path('M1307 605L1437 596 1477 621 1456 619 1434 606 1308 614Z', '#94825c') +
        path('M1309 615L1435 607 1457 621 1433 640 1308 645Z', '#665a40') +
        path('M1314 623L1350 620M1314 631L1337 628M1390 616L1426 614M1406 635L1434 631', 'none', 'stroke="#a18c5d" stroke-width="2" opacity=".35"') +
        path('M1354 624L1411 621M1397 612L1412 621 1399 632', 'none', 'stroke="#d5c19a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".76"') +
        `<circle cx="1377" cy="616" r="2.5" fill="#292c26"/><circle cx="1376" cy="638" r="2.5" fill="#292c26"/>` +
        path('M1354 773L1362 749 1367 765 1387 745 1380 770 1399 761 1394 775Z', '#26352c'));
  }
  // Reuse the selected battlefield SVG; source text may arrive after startup.
  function campaignBackdropSource(stage) {
    const mood=G.HonroEnvironment?.campaignMood(stage),finish=G.HonroEnvironment?.ACT1_FAR;
    const uri=mood&&G.HONRO_ACT1_FAR_DATA?.[mood.variant];
    const source=uri&&finish?(G.HONRO_SVG_SOURCES?.[uri]||(/^data:image\/svg\+xml;base64,/.test(uri)&&G.atob?G.atob(uri.slice(uri.indexOf(',')+1)):'')):'';
    return {mood,finish,source};
  }
  function campaignBackdrop(stage, id, backdrop=campaignBackdropSource(stage)) {
    const {mood,finish,source}=backdrop;
    if(!source)return '';
    // Inline the vector markup rather than nesting an SVG data-image: retained
    // SVG-in-SVG images are inconsistently decoded by screenshot renderers.
    // All artwork paths are unchanged; only document-local IDs are namespaced.
    const vector=source.replace(/<title\b[^>]*>[\s\S]*?<\/title>|<desc\b[^>]*>[\s\S]*?<\/desc>/g,'').replace(/<svg\b[^>]*>/,'<g>').replace(/<\/svg>/,'</g>').replace(/id="([^"]+)"/g,(_,key)=>`id="${id}-far-${key}"`).replace(/url\(#([^\)]+)\)/g,(_,key)=>`url(#${id}-far-${key})`);
    const brightness=finish.brightness[mood.variant];
    return `<defs><filter id="${id}-distance" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="${finish.saturation}"/><feComponentTransfer><feFuncR type="linear" slope="${brightness}"/><feFuncG type="linear" slope="${brightness}"/><feFuncB type="linear" slope="${brightness}"/></feComponentTransfer></filter></defs>`+
      group('campaign-distant-landscape',`<g filter="url(#${id}-distance)">${vector}</g><path d="M0 0H1600V900H0Z" fill="${finish.veil}" opacity="${finish.veilOpacity}"/><path d="M0 0H1600V900H0Z" fill="${mood.tint}" opacity="${mood.opacity}"/>`,`data-rest-backdrop="${mood.variant}"`);
  }
  function warehouseApproach(p){
    // The chapter-eight rest is outside a warehouse. A low side elevation and
    // warm doorway frame the distant gorge without closing the fire clearing.
    return group('warehouse-approach',
      path('M339 513L537 509 638 542V687L332 691Z','#293532')+
      path('M537 509L638 542V687L537 674Z','#19282b')+
      path('M304 514L342 484 524 463 666 535 645 550 530 513 332 534Z','#14272c')+
      path('M325 508L347 491 523 471 643 530 529 501 342 522Z','#6e7565')+
      path('M335 529H347V688H335Z M523 515H536V676H523Z M624 546H635V684H624Z','#71614a')+
      path('M381 547H465V682H381Z','#121f22')+
      path('M389 552H454V675H389Z','#9a7746','opacity=".42"')+
      path('M407 550H413V675H407Z M383 598H463V605H383Z','#453e30')+
      path('M551 567L608 581V631L551 618Z','#354842')+
      path('M558 573L600 583V591L558 581Z M558 591L600 601V609L558 599Z','#7a8068','opacity=".48"')+
      path('M325 688L536 674 650 687 643 700 327 704Z','#58604f')+
      rock(604,704,.28,p));
  }
  function retainedGuardianLandmark(uri){
    if(!uri)return '';
    return group('distant-taut-thread',`<path d="M1210 579Q1370 557 1570 552" fill="none" stroke="#9b5753" stroke-width="1.3" opacity=".42"/>`)+
      group('guardian-root-stairs',`<image href="${uri}" x="-75" y="${751-740*512/1536}" width="740" height="${740*512/1536}"/>`);
  }
  function retainedRestFall(id){
    // Existing waterfall clip, ribbons and foam; motionFrame is unchanged.
    return `<defs><clipPath id="${id}-fall"><path d="M421-60Q438 123 436 280T428 470Q418 575 395 644Q477 659 589 646Q554 549 554 450T570 260Q574 105 577-60Z"/></clipPath></defs>`+
      group('waterfall-part-behind-shelf',`<g clip-path="url(#${id}-fall)">`+path('M395-60H617V662H395Z','#8da7a5','opacity=".65"')+
      path('M460-170C448 55 477 230 456 440T449 850','none','stroke="#d6e3d8" stroke-width="3" stroke-dasharray="34 68 113 92" opacity=".25" data-rest-motion="rest5-fall" data-rest-phase="0"')+
      path('M512-190Q535 87 515 310T535 850','none','stroke="#e3e9dd" stroke-width="2" stroke-dasharray="55 107 87 66" opacity=".2" data-rest-motion="rest5-fall" data-rest-phase=".7"')+'</g>')+
      group('small-fall-contact',path('M403 648Q421 634 443 643Q461 627 486 643Q510 630 533 646Q553 637 575 651Q530 662 489 657T403 648Z','#c9d9cf','data-rest-motion="rest5-foam"'));
  }
  function rasterRestBackdrop(style,id){
    const frame=G.HonroEnvironmentVectorKit.REST_BACKDROPS[style.backdrop];
    const uri=G.HONRO_REST_BACKDROPS?.images?.[style.backdrop];
    const [x,y,w,h]=frame.rect;
    return group('independent-raster-distance',
      path('M-1600-900H3200V1800H-1600Z',frame.veil)+
      (uri?`<image data-rest-raster="${style.backdrop}" href="${uri}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>`:'')+
      path('M-1600-900H3200V1800H-1600Z',frame.veil,`opacity="${frame.opacity}"`),
      `data-rest-backdrop="raster-${style.backdrop}"`);
  }
  // Shared world kit, retained menu SVG adapter. Static nodes compile once;
  // the existing motion loop continues to own the retained live transforms.
  // Same retained SVG geometry/images; only the agreed outdoor Act3 colour
  // mapping changes. Interiors and underground keep their existing palettes.
  function restColour(svg,stage){
    const palette=G.HonroEnvironment?.act3Palette({honroStage:stage});if(!palette)return svg;
    const id=`honro-rest-overcast-${stage}`;
    const filter=`<filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values=".22"/><feComponentTransfer><feFuncR type="linear" slope=".92" intercept=".12"/><feFuncG type="linear" slope=".84" intercept=".10"/><feFuncB type="linear" slope=".69" intercept=".07"/></feComponentTransfer></filter>`;
    return svg.replace(/#[0-9a-f]{6}(?:[0-9a-f]{2})?\b/gi,colour=>palette.paint(colour)).replace('</defs>',filter+'</defs>').replace(/<image /g,`<image filter="url(#${id})" `);
  }
  function sharedRest(stage,variant){
    const K=G.HonroEnvironmentVectorKit,style=K.REST_STYLES[stage];
    const underground=!!style.underground,id=`honro-rest-shared-${stage}`;
    const guardian=stage===10?G.HONRO_REST_BACKDROPS?.landmarks?.guardianRootSteps:null;
    const key=`shared-rest:${stage}:${G.HONRO_REST_BACKDROPS?.revision||0}:${!!guardian}`;
    if(cache.has(key))return cache.get(key);
    const assembly=K.compileRestScene(stage);
    const p=underground?{...palettes.cave}:palettes[variant];
    const defs='<defs>'+gradient(`${id}-sky`,p.sky,p.horizon)+gradient(`${id}-mountain`,p.ridge,p.horizon)+gradient(`${id}-water`,'#526f70','#263f46')+
      gradient(`${id}-granite`,p.light,p.ridge)+`<linearGradient id="${id}-mist" x2="0" y2="1"><stop stop-color="${p.mist}" stop-opacity="0"/><stop offset=".6" stop-color="${p.mist}" stop-opacity=".25"/><stop offset="1" stop-color="${p.mist}" stop-opacity="0"/></linearGradient>`+
      `<radialGradient id="${id}-halo"><stop stop-color="${p.mist}" stop-opacity=".2"/><stop offset="1" stop-color="${p.mist}" stop-opacity="0"/></radialGradient>`+
      `<radialGradient id="${id}-fire-ground"><stop stop-color="#c29659" stop-opacity=".3"/><stop offset="1" stop-color="#ab703d" stop-opacity="0"/></radialGradient>`+
      `<radialGradient id="${id}-fire-halo"><stop stop-color="#edb65c" stop-opacity=".3"/><stop offset="1" stop-color="#d29748" stop-opacity="0"/></radialGradient></defs>`;
    const body=(compiled,name)=>K.svgScene(compiled,{prefix:id+'-'+name}).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');
    const far=rasterRestBackdrop(style,id);
    const water=style.water?group('rest-water-reach',path('M-40 619Q326 600 666 625T1640 614V810H-40Z',`url(#${id}-water)`)+path('M-20 662Q129 650 274 664M967 652Q1197 636 1450 651M1090 680L1540 676','none','stroke="#b0beb0" stroke-width="2" opacity=".29" data-rest-motion="ripples"')):'';
    const buildings=assembly.architecture.groups.map((part,i)=>{
      const clip=id+'-architecture-clip-'+i;
      return group(part.id,(part.clipD?`<defs><clipPath id="${clip}"><path d="${part.clipD}"/></clipPath></defs>`:'')+group('shared-architecture-part',body(part.compiled,'architecture-'+i),part.clipD?`clip-path="url(#${clip})"`:''));
    }).join('');
    // Preserve the unique existing root/stair landmark without a new design.
    const landmark=retainedGuardianLandmark(guardian);
    const grass=group('rest-edge-grass',path('M45 843q-11-44-34-61 28 9 43 51 1-45 20-67-10 32-8 70 17-23 37-29-18 16-25 36z','#52604d','opacity=".56"'),'data-rest-motion="grass" data-rest-phase=".2"');
    const flag=style.flag?group('rest-gate-cloth',path('M367 451H373V613H367Z','#665b47')+group('retained-wind-cloth',path('M373 456Q413 449 442 461L432 505Q401 492 373 501Z','#85775a'),'data-rest-motion="grass" data-rest-phase="1.9"')):'';
    const floor=group('shared-rest-ground',body(assembly.ground,'ground'));
    const light=group('fire-ground-light',glow(800,758,300,103,`${id}-fire-ground`),'data-rest-motion="fire-ground"');
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" data-journey-art="shared-${style.name}" data-rest-stage="${stage}" data-journey-layer="${underground?'underground':'surface'}">`+defs+far+water+buildings+(stage===5?retainedRestFall(id):'')+floor+body(assembly.near,'near')+landmark+flag+weather(variant,underground)+grass+light+campProps(id)+'</svg>';
    const coloured=restColour(svg,stage);cache.set(key,coloured);return coloured;
  }
  function scene(variant, layer = 'surface', stage = 0) {
    variant = variants.includes(variant) ? variant : 'forest';
    layer = variant === 'cave' || layer === 'underground' ? 'underground' : 'surface';
    const underground = layer === 'underground';
    if(G.HonroEnvironmentVectorKit?.REST_STYLES[stage])return sharedRest(stage,variant);
    const backdrop=underground?null:campaignBackdropSource(stage);
    const key = `scene:${variant}:${layer}:${stage}:${!!backdrop?.source}`;
    if (cache.has(key)) return cache.get(key);
    const p = underground ? {...palettes[variant], sky:'#101f28', horizon:'#38565d', ridge:'#223d48', mist:'#83a4a5'} : palettes[variant];
    const id = `honro-journey-${variant}-${layer}`;
    const defs = `<defs>` +
      gradient(`${id}-sky`, p.sky, p.horizon) + gradient(`${id}-mountain`, p.ridge, p.horizon) +
      gradient(`${id}-ground`, p.land, '#111d22') +
      `<linearGradient id="${id}-granite" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="${p.light}" stop-opacity=".7"/><stop offset="1" stop-color="${p.ridge}" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="${id}-mist" x2="0" y2="1"><stop offset="0" stop-color="${p.mist}" stop-opacity="0"/><stop offset=".6" stop-color="${p.mist}" stop-opacity=".32"/><stop offset="1" stop-color="${p.mist}" stop-opacity="0"/></linearGradient>` +
      gradient(`${id}-water`, underground ? '#45686e' : '#698582', '#2b454d') +
      `<radialGradient cx="50%" cy="50%" r="50%" id="${id}-halo"><stop offset="0" stop-color="${p.mist}" stop-opacity=".22"/><stop offset="1" stop-color="${p.mist}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient cx="50%" cy="50%" r="50%" id="${id}-fire-ground"><stop offset="0" stop-color="#c29659" stop-opacity=".3"/><stop offset=".5" stop-color="#b17d43" stop-opacity=".13"/><stop offset="1" stop-color="#ab703d" stop-opacity="0"/></radialGradient>` +
      `<radialGradient cx="50%" cy="50%" r="50%" id="${id}-fire-halo"><stop offset="0" stop-color="#edb65c" stop-opacity=".3"/><stop offset=".35" stop-color="#d29748" stop-opacity=".11"/><stop offset="1" stop-color="#d29748" stop-opacity="0"/></radialGradient></defs>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" data-journey-art="${variant}" data-journey-layer="${layer}">` + defs +
      (underground ? cavernBackdrop(p, id) : campaignBackdrop(stage,id,backdrop)||farLandscape(p, id, variant)) + placeLandscape(variant, p, id, underground) + (stage===8&&!underground?warehouseApproach(p):'') + weather(variant, underground) + campGround(p, id) + campProps(id) + '</svg>';
    cache.set(key, svg);
    return svg;
  }

  function weather(variant, underground){
    if(underground)return group('cave-condensation',path('M613 273l-2 18m447-1-2 20m196 112-2 17','none','stroke="#b2c5bd" stroke-width="2" stroke-linecap="round" opacity=".24"'),'data-rest-motion="rain" data-rest-phase=".36"');
    if(variant!=='river')return '';
    return group('passing-fine-rain',path('M982 375l-13 42m67-103-11 37m108 27-12 42m80-97-9 32m82 27-12 39m70-125-9 27m64 69-9 32m-423 64-8 28m161-8-8 29m281-4-8 29','none','stroke="#c6cfc0" stroke-width="2" stroke-linecap="round" opacity=".22"'),'data-rest-motion="rain" data-rest-phase=".15"');
  }

  // Deterministic, presentation-only motion. Only retained transforms/opacity
  // change: no path regeneration, filters, random particles or camera parallax.
  // The same attributes can be rasterized by the Native proof harness.
  function motionFrame(kind, seconds = 0, phase = 0) {
    const t = Math.max(0, Number(seconds) || 0), s = Math.sin;
    const n = v => Number(v.toFixed(4));
    const around = (x, y, sx, sy, angle = 0) => `translate(${x} ${y}) rotate(${n(angle)}) scale(${n(sx)} ${n(sy)}) translate(${-x} ${-y})`;
    const flicker = s(t * 8.1) * .62 + s(t * 13.7 + .8) * .25 + s(t * 4.3 + 2) * .13;
    switch (kind) {
      case 'flame-outer': return {transform:around(800,758,1 + flicker * .07,1 + s(t * 7.3) * .11 + flicker * .035,s(t * 5.4) * 2.1),opacity:String(n(.93 + flicker * .06))};
      case 'flame-inner': return {transform:around(800,758,1 - flicker * .10,1 + s(t * 9.2 + .5) * .13,-s(t * 6.7) * 2.8)};
      case 'flame-core': return {transform:around(803,756,1 + s(t * 11.1) * .09,1 + s(t * 8.4 + 1) * .12),opacity:String(n(.91 + s(t * 7.8) * .08))};
      case 'fire-ground': return {transform:around(800,758,1 + flicker * .045,1 + flicker * .07),opacity:String(n(.86 + flicker * .13))};
      case 'fire-halo': return {transform:around(800,737,1 + flicker * .09,1 + flicker * .11),opacity:String(n(.88 + flicker * .11))};
      case 'ember': {const u = ((t / 2.8 + phase) % 1 + 1) % 1;return {transform:`translate(${n(s(u * 5 + phase * 8) * 9)} ${n(-u * 78)})`,opacity:String(n(s(Math.PI * u) * .72))};}
      case 'rest5-fall': return {'stroke-dashoffset':String(n(-t*110-phase*137))};
      case 'rest5-foam': return {opacity:String(n(.65+s(t*2.1)*.09))};
      case 'pine-crown': return {transform:`rotate(${n(s(t * .85 + phase) * .42)} 0 -255)`};
      case 'grass': return {transform:`translate(${n(s(t * .65 + phase) * 1.7)} ${n(s(t * .91 + phase) * .4)})`};
      case 'rain': {const u=((t/8+phase)%1+1)%1;return {transform:`translate(${n(u*12)} ${n(u*55)})`,opacity:String(n(.35+s(Math.PI*u)*.65))};}
      case 'lantern': return {transform:`rotate(${n(s(t * 1.15) * 1.4)} 273 516)`,opacity:String(n(.92 + s(t * 2.3) * .06))};
      case 'cloud': return {transform:`translate(${n(s(t * .14) * 12)} 0)`};
      case 'mist': return {transform:`translate(${n(s(t * .23) * 9)} ${n(s(t * .31) * 1.6)})`,opacity:String(n(.94 + s(t * .39) * .06))};
      case 'ripples': return {transform:`translate(${n(s(t * .8) * 4)} ${n(s(t * 1.2) * .6)})`,opacity:String(n(.25 + s(t * .9) * .045))};
      default: return {};
    }
  }

  function atlasRelief(id) {
    // Individually drawn, landscape-scale mountain systems. The empty river
    // basin belongs to the route/pin layer; this painting never knows progress.
    const wash = `url(#${id}-ridge)`, face = `url(#${id}-stone)`, ink = `url(#${id}-ink)`;
    return group('painted-mountain-systems',
      group('northwestern-folds',
        path('M-35 221C17 205 36 164 72 154Q111 148 138 119Q160 92 174 91L190 95Q201 109 204 124L224 130L253 123Q269 90 300 89L321 63 340 69Q359 110 387 113L418 106Q450 63 482 64Q491 42 504 44L522 51 524 72Q541 91 567 98L594 89Q621 69 640 87C667 112 669 146 704 157Q749 181 801 195L833 246Q706 270 654 266C582 284 531 255 450 275S296 258 223 269 63 257-35 292Z', wash) +
        path('M20 242C57 228 62 193 94 183L136 169 156 142 180 123Q193 144 217 157L254 153Q264 125 289 124L309 106 326 111Q342 151 374 158L423 144Q436 123 460 116L492 80 507 82Q521 120 552 138L592 133 620 113 638 121C659 152 647 174 690 195L737 232Q621 239 568 253L458 269 358 254 241 280 131 260 20 281Z', wash, 'opacity=".42"') +
        path('M174 91L190 95Q207 137 229 150L247 153C225 166 209 180 197 207L171 225Q172 188 164 175L176 148 166 142 138 176 107 185 80 215 58 223 76 183 119 156 138 119Z M321 63L340 69Q349 99 373 113L384 129 362 120 341 104 326 92 313 130 288 159 279 194 251 223 262 174 274 147 292 126 300 89Z M504 44L522 51Q527 90 554 114L575 121 589 147 566 143 541 125 526 102 511 88C500 128 490 151 463 169L452 202 427 218 439 177 471 136 482 98Z M620 113L638 121Q649 144 652 165L676 187 651 183 628 163 619 147 605 170 578 185 565 213 542 224 555 188 592 158Z', face) +
        path('M187 101Q200 140 192 166L180 185Q192 215 214 225L250 239C202 234 174 223 163 200L175 169Z M331 83C348 117 333 139 340 164L357 192 381 208Q348 205 329 181L312 156 322 132Z M510 68C524 107 507 146 515 173L542 207 581 224Q530 221 507 199L486 177 490 149Z M639 135C644 166 671 187 684 204L722 216 690 218 658 204 635 183 621 169Z', ink) +
        path('M37 255C109 229 152 244 203 241M247 248C314 220 367 250 412 240M429 252C505 227 569 244 606 235M587 255C649 236 710 250 769 239', 'none', 'stroke="#91a08a" stroke-width="3" stroke-opacity=".12" stroke-linecap="round"')) +
      group('northern-granite-spine',
        path('M842 253C884 235 901 206 935 202L959 180 987 183Q1005 154 1032 145L1051 108 1077 108 1093 128 1112 122 1136 83 1155 80 1173 107 1198 102 1219 69Q1219 42 1231 44L1248 39 1262 56 1264 80 1274 99 1298 117 1320 118 1339 141 1366 150 1383 134 1403 139 1422 171 1451 174 1480 201 1516 213 1530 239 1571 255 1590 285C1505 308 1451 287 1388 305S1261 281 1190 286 1071 267 993 284 893 279 842 289Z', wash) +
        path('M963 240L993 222 1014 182 1039 171 1063 134 1079 140 1082 166 1111 166 1149 112 1161 121 1170 150 1211 146 1245 84 1265 139 1301 150 1327 181 1359 191 1387 173 1403 192 1431 209 1465 233 1504 244 1557 281C1457 293 1401 283 1360 285L1260 295 1169 272 1098 288 1026 273 946 277Z', wash, 'opacity=".4"') +
        path('M1051 108L1077 108 1093 128 1080 140 1067 123 1058 151 1043 184 1018 197 1002 227 975 245 1000 205 1011 174 1032 145Z M1136 83L1155 80 1173 107 1172 126 1155 108 1146 117 1131 151 1102 184 1088 224 1067 236 1077 199 1110 154Z M1219 69L1231 44 1248 39 1262 56 1274 99 1298 117 1320 118 1339 141 1322 152 1295 137 1277 128 1252 79 1240 69 1229 111 1208 149 1201 185 1166 221 1145 230 1163 192 1185 153 1198 102Z M1383 134L1403 139 1422 171 1451 174 1480 201 1471 211 1445 193 1415 190 1393 162 1381 177 1356 212 1329 234 1348 204 1366 150Z', face) +
        path('M1248 54C1261 102 1251 129 1269 164L1300 193 1310 230 1341 256Q1284 248 1264 219L1255 185 1236 152 1240 114Z M1157 99L1172 126 1170 160 1151 186 1149 220 1127 246 1130 207 1145 171Z M1403 149L1418 176 1412 207 1440 242 1463 256 1420 247 1394 221 1390 190Z', ink) +
        path('M953 274C1028 250 1117 281 1161 268M1195 272Q1271 257 1328 275M1378 290C1444 267 1497 282 1545 278', 'none', 'stroke="#acb195" stroke-opacity=".1" stroke-width="3" stroke-linecap="round"')) +
      group('eastern-stone-escarpment',
        path('M1368 591C1402 566 1418 525 1457 509L1480 475 1477 452 1508 425 1523 389 1542 386 1566 409 1576 444 1603 458 1628 436 1652 443 1672 481 1697 496 1716 532 1737 531 1767 564 1822 582V698Q1730 667 1678 695C1633 711 1597 672 1542 688S1437 656 1371 670Z', wash) +
        path('M1508 425Q1519 385 1542 386L1566 409 1576 444 1603 458 1594 483 1567 467 1555 432 1536 408 1527 447 1505 478 1496 516 1463 551 1444 556 1465 518 1477 474 1477 452Z M1628 436L1652 443 1672 481 1697 496 1716 532 1692 523 1661 493 1641 465 1631 489 1604 516 1585 561 1558 582 1575 532 1604 491Z', face) +
        path('M1541 403C1550 445 1535 473 1550 508L1575 540 1561 588 1592 628 1539 612 1526 579 1533 549 1517 512 1518 469Z M1655 456L1672 481 1697 496 1716 532 1746 552 1757 589 1791 610 1741 599 1720 569 1686 552 1666 518Z', ink) +
        path('M1432 631Q1510 603 1599 647T1781 649', 'none', 'stroke="#8a9d8a" stroke-opacity=".11" stroke-width="3"')) +
      group('southwestern-wooded-ridges',
        path('M-25 781C18 763 24 728 55 718Q84 716 107 689L135 681 154 698 176 691Q188 652 215 646L239 626 256 633Q275 669 307 677L330 675 355 704 379 705 392 738 416 749 435 780C481 785 495 827 526 836L558 829 588 843 608 868 641 874 660 905 710 928 730 984Q639 1002 548 982T367 996 198 969 65 948L-25 944Z', wash) +
        path('M107 689L135 681 154 698 143 711 125 705 105 736 84 748 69 775 34 794 55 757 79 739Z M239 626L256 633Q263 666 282 680L307 677 330 675 355 704 348 718 318 699 290 710 267 694 250 664C239 706 219 722 209 753L180 780 153 788 178 754 195 714 215 689 215 646Z M435 780Q478 787 501 818L526 836 558 829 577 842 550 848 522 858 497 843 482 822 460 808 449 842 417 873 400 905 371 919 386 879 412 843Z M608 868L641 874 660 905 689 919 679 935 649 920 629 898 612 891 593 916 571 940 541 949 564 919Z', face) +
        path('M250 649C264 689 246 718 260 748L290 775 314 786 283 799 250 777 230 748 234 711Z M454 798C468 833 447 858 468 887L496 912 532 928 491 931 457 910 437 881 440 848Z', ink) +
        path('M25 869C117 822 201 856 272 833S379 838 424 868M221 929C291 902 344 938 391 927M448 969C524 941 622 969 689 958', 'none', 'stroke="#a4ac8b" stroke-opacity=".1" stroke-width="3" stroke-linecap="round"')) +
      group('southeastern-long-ridge',
        path('M1238 977C1295 959 1305 925 1344 916L1371 885 1392 889 1419 862 1443 857 1461 828 1487 818 1506 829 1520 860 1561 868 1583 890 1624 896 1643 918 1676 922 1710 947 1761 951 1824 981V1069H1198Z', wash) +
        path('M1461 828L1487 818 1506 829 1520 860 1561 868 1583 890 1550 892 1519 877 1494 849 1478 852 1467 881 1436 905 1424 935 1388 953 1401 925 1423 893 1443 857Z M1624 896L1643 918 1676 922 1710 947 1685 950 1654 936 1634 931 1613 919 1594 944 1568 959 1537 967 1562 942 1583 921Z', face) +
        path('M1498 839L1520 860 1531 892 1516 921 1543 947 1574 959 1525 957 1498 937 1505 909 1493 880Z', ink)) +
      // Continuous, translucent valley veils dissolve the ink into the map.
      // Large low-contrast shapes replace repeated decorative contour noise.
      group('atlas-valley-mist',
        path('M-30 222C110 205 208 254 322 237S538 230 686 218L811 239 850 283C692 261 622 296 478 275S217 288 116 267L-30 289Z', `url(#${id}-mist)`) +
        path('M831 256C958 235 1043 269 1167 253S1381 272 1519 259L1579 283C1424 296 1328 307 1208 289S1007 291 831 294Z', `url(#${id}-mist)`) +
        path('M1397 595C1495 566 1548 627 1648 607S1773 613 1829 625V687C1711 646 1648 681 1552 657S1461 661 1397 641Z', `url(#${id}-mist)`) +
        path('M-30 900C115 844 245 903 363 886S551 939 713 923L753 974C572 945 521 983 365 948S127 963-30 961Z', `url(#${id}-mist)`) +
        path('M47 302C179 279 227 305 338 294S550 308 659 293M974 315C1078 306 1119 325 1210 313M1435 700C1536 675 1644 703 1743 684M107 977C204 957 274 983 335 976', 'none', 'stroke="#aab49b" stroke-opacity=".1" stroke-width="2" stroke-linecap="round"')));
  }
  function atlasStoneStrata(id) {
    // Underground retains its chamber geography, without outdoor peak stamps.
    return group('subterranean-stone-strata',
      path('M379 147C425 130 438 105 474 100L513 84 542 91 574 75 602 88 614 106 651 111 682 143 722 154Q625 160 591 148L553 162 491 150 427 170Z M826 669L853 631 889 623 918 598 940 607 956 640 989 656 960 669 917 658 890 675Z M1326 981L1370 950 1405 946 1448 914 1482 926 1520 911 1553 933 1572 952 1628 967 1681 988 1576 1001 1519 986 1446 1003Z', `url(#${id}-ridge)`, 'opacity=".48"') +
      path('M474 100L513 84 542 91 574 75 602 88 614 106 651 111 644 123 602 117 575 97 547 112 515 102 485 121 451 126Z M889 623L918 598 940 607 956 640 938 632 920 616 906 637 879 643Z M1405 946L1448 914 1482 926 1520 911 1553 933 1572 952 1548 945 1522 929 1485 942 1450 933 1420 955Z', `url(#${id}-stone)`, 'opacity=".42"'));
  }
  function atlas(layer) {
    if(layer==='city'&&G.HonroAct3Journey)return G.HonroAct3Journey.atlas();
    layer = layers.includes(layer) ? layer : 'surface';
    const key = `atlas:${layer}`;
    if (cache.has(key)) return cache.get(key);
    const underground = layer === 'underground', id = `honro-atlas-${layer}`;
    const base = `<defs>` +
      `<linearGradient id="${id}-ridge" x2=".14" y2="1"><stop stop-color="#617366" stop-opacity=".70"/><stop offset=".48" stop-color="#455b50" stop-opacity=".65"/><stop offset="1" stop-color="#30483f" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="${id}-stone" x2=".2" y2="1"><stop stop-color="#adb095" stop-opacity=".57"/><stop offset=".52" stop-color="#91a08a" stop-opacity=".29"/><stop offset="1" stop-color="#91a08a" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="${id}-ink" x2=".2" y2="1"><stop stop-color="#142b2e" stop-opacity=".76"/><stop offset=".65" stop-color="#1b3233" stop-opacity=".63"/><stop offset="1" stop-color="#233a37" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="${id}-mist" x2="0" y2="1"><stop stop-color="#aab49b" stop-opacity="0"/><stop offset=".48" stop-color="#aab49b" stop-opacity=".10"/><stop offset="1" stop-color="#aab49b" stop-opacity="0"/></linearGradient>` +
      `${gradient(`${id}-paper`, underground ? '#15272d' : '#28382f', underground ? '#101b22' : '#172a2b')}<radialGradient cx="50%" cy="50%" r="50%" id="${id}-wash"><stop offset="0" stop-color="${underground ? '#698380' : '#b4aa7c'}" stop-opacity=".2"/><stop offset="1" stop-color="#768573" stop-opacity="0"/></radialGradient></defs>` +
      path('M0 0H1800V1050H0Z', `url(#${id}-paper)`) +
      glow(800, 500, 850, 540, `${id}-wash`) +
      path('M43 99Q365 42 685 77T1331 75L1758 104V954Q1426 1000 1147 969T523 985L41 951Z', 'none', 'stroke="#879580" stroke-opacity=".11" stroke-width="2"');
    const geography = underground ? group('subterranean-landforms',
      // Large chamber mouths are centered on the authored map anchors. Passage
      // branches describe adjacency; the host adds progress-sensitive routes.
      path('M0 0H1800V1050H0Z', '#293b3e') +
      path('M0 18L193 73 382 43 557 126 727 91 939 139 1117 71 1332 116 1516 79 1800 143V0H0Z M0 1004L188 974 332 1004 546 948 697 988 891 965 1091 1003 1264 949 1491 972 1651 934 1800 969V1050H0Z', '#4c5b54', 'opacity=".4"') +
      path('M230 200C389 221 435 374 580 400S925 294 1080 300 1216 420 1320 490 1301 657 1290 765M580 400C620 520 711 610 670 740S398 850 270 890M670 740C914 760 1054 857 1290 765', 'none', 'stroke="#829180" stroke-opacity=".2" stroke-width="132" stroke-linecap="round"') +
      path('M230 200C389 221 435 374 580 400S925 294 1080 300 1216 420 1320 490 1301 657 1290 765M580 400C620 520 711 610 670 740S398 850 270 890M670 740C914 760 1054 857 1290 765', 'none', 'stroke="#142a32" stroke-width="98" stroke-linecap="round"') +
      group('stone-gate-chamber', path('M113 131L164 99 253 108 299 147 330 192 302 257 249 286 179 268 118 230 99 172Z', '#162b33') + path('M113 131L164 99 253 108 299 147 318 178 285 155 247 127 174 119 130 150 109 190 99 172Z', '#68766b', 'opacity=".42"')) +
      group('village-chamber', path('M377 385L414 308 482 289 530 267 612 282 703 302 756 360 739 453 703 495 622 522 537 492 461 508 390 461 365 418Z', '#172e35') + path('M377 385L414 308 482 289 530 267 612 282 703 302 756 360 724 347 687 325 611 306 533 295 490 311 440 333 411 391Z', '#708071', 'opacity=".29"')) +
      group('waterworks-chamber', path('M495 702L536 634 599 616 683 623 750 654 791 717 769 796 701 832 630 844 558 812 492 770 478 738Z', '#19343d') + path('M495 702L536 634 599 616 683 623 750 654 767 687 737 678 676 649 607 640 551 655 520 703Z', '#687e73', 'opacity=".31"')) +
      group('temple-chamber', path('M909 284L947 215 1012 176 1091 183 1180 216 1230 282 1218 345 1170 384 1099 405 1010 380 934 386 894 343Z', '#172c34') + path('M909 284L947 215 1012 176 1091 183 1180 216 1230 282 1200 267 1164 241 1084 206 1018 200 968 235 943 282Z', '#778072', 'opacity=".32"')) +
      group('hoist-chamber', path('M1201 470L1237 416 1311 381 1369 403 1445 430 1479 489 1443 561 1378 589 1307 572 1242 552 1186 512Z', '#192f35')) +
      group('bell-vault', path('M1075 747L1114 673 1189 633 1261 640 1321 664 1405 661 1470 713 1503 799 1481 863 1420 918 1332 930 1262 910 1184 924 1100 870 1070 812Z', '#13282f') + path('M1075 747L1114 673 1189 633 1261 640 1321 664 1405 661 1470 713 1487 751 1453 735 1395 688 1313 691 1254 667 1199 658 1137 695 1107 750Z', '#6c796e', 'opacity=".32"')) +
      group('exit-chamber', path('M124 848L181 806 251 811 298 832 353 834 389 883 369 940 304 970 224 959 164 974 112 931 97 885Z', '#1c343b')) +
      path('M604 461C636 531 693 589 699 643S702 725 670 740 567 790 514 813 371 858 255 905 184 942 151 958', 'none', 'stroke="#628e94" stroke-width="29" stroke-opacity=".18"') +
      path('M604 461C636 531 693 589 699 643S702 725 670 740 567 790 514 813 371 858 255 905 184 942 151 958', 'none', 'stroke="#95b0a5" stroke-width="3" stroke-opacity=".24"') +
      path('M811 499L854 457 905 460 941 522 922 576 864 588 829 554Z M879 811L920 853 970 862 1007 824 986 783 938 761Z', '#627164', 'opacity=".22"') +
      path('M797 517L815 577 858 607 903 592 911 626 875 651 811 608 778 555Z M1537 344L1581 365 1626 336 1634 382 1594 400 1549 389Z', '#819080', 'opacity=".14"') +
      atlasStoneStrata(id) +
      path('M471 375H530V383H471Z M478 375V351H483V375Z M519 375V351H524V375Z M460 351Q480 357 501 331 520 353 541 349L535 359H467Z M1040 276H1131V286H1040Z M1051 277V236H1058V277Z M1115 277V236H1122V277Z M1026 236Q1053 245 1085 212 1117 239 1145 232L1135 249H1037Z', '#b5ac84', 'opacity=".28"')) :
      group('surface-geography',
        path('M-30 258C159 249 162 339 308 377S420 501 551 519 639 655 755 682 810 794 956 825 1136 880 1215 1069', 'none', 'stroke="#93b8af" stroke-opacity=".07" stroke-width="143"') +
        path('M-30 258C159 249 162 339 308 377S420 501 551 519 639 655 755 682 810 794 956 825 1136 880 1215 1069', 'none', 'stroke="#7b9c97" stroke-opacity=".37" stroke-width="35"') +
        path('M-30 258C159 249 162 339 308 377S420 501 551 519 639 655 755 682 810 794 956 825 1136 880 1215 1069', 'none', 'stroke="#c3cbb0" stroke-opacity=".19" stroke-width="3"') +
        path('M551 519C580 452 668 476 677 392S761 327 788 227M810 748C921 702 980 727 1038 663S1164 647 1214 544', 'none', 'stroke="#91b1a4" stroke-opacity=".23" stroke-width="8"') +
        atlasRelief(id) +
        path('M-30 401Q182 398 215 443T407 486M839 892Q1047 862 1088 929T1303 958M1302 352Q1457 316 1506 364T1778 365M845 97Q925 82 996 108', 'none', 'stroke="#aab49b" stroke-opacity=".09" stroke-width="2"') +
        path('M444 470L471 444 493 451 528 481 518 488 487 462 473 460 454 480Z M1208 521H1299V533H1208Z M1218 524V482H1226V524Z M1283 524V482H1291V524Z M1193 482Q1223 491 1252 457 1281 484 1313 477L1303 494H1203Z', '#d1c199', 'opacity=".3"'));
    const compass = group('map-compass', `<g transform="translate(1643 158)">` +
      `<circle r="53" fill="none" stroke="#b5ae8b" stroke-opacity=".18"/>` +
      path('M0-66L10-10 0-17-10-10Z M0 66L-10 10 0 17 10 10Z', '#b5b295', 'opacity=".6"') +
      path('M-66 0L-10-7-17 0-10 7Z M66 0L10 7 17 0 10-7Z', '#b5b295', 'opacity=".3"') +
      `<circle r="5" fill="#b5b295" opacity=".6"/></g>`);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1800 1050" width="1800" height="1050" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" data-journey-atlas="${layer}">` + base + geography + compass + '</svg>';
    cache.set(key, svg);
    return svg;
  }
  // Expanded paper keeps authored places in their original world coordinates.
  // The surrounding landscape is painted, not a CSS gutter or stretched bitmap.
  const bookFrame = Object.freeze({ x: -180, y: -105, width: 2160, height: 1260 });
  function bookAtlas(layer) {
    const key = `book:${layer}`;
    if (cache.has(key)) return cache.get(key);
    let svg = atlas(layer).replace('viewBox="0 0 1800 1050"', 'viewBox="-180 -105 2160 1260"')
      .replace('width="1800" height="1050"', 'width="2160" height="1260"');
    const city = layer === 'city', underground = layer === 'underground';
    const paper = city ? 'city-paper' : `honro-atlas-${layer}-paper`;
    // Extend the existing paper gradient itself, avoiding a visible join.
    svg = svg.replace(/M0 0H1800V1050H0Z|M0 0h1800v1050H0z/g, 'M-180 -105H1980V1155H-180Z')
      .replace(/<path d="M43 99[^>]+\/>/, '');
    // Move only clipping-edge endpoints outward; authored peaks, settlements
    // and route landmarks keep their exact positions.
    if (!city && !underground) svg = svg
      .replaceAll('M-35 221', 'M-190 221').replaceAll('63 257-35 292Z', '63 257-190 292Z')
      .replaceAll('M-25 781', 'M-190 781').replaceAll('L-25 944Z', 'L-190 944Z')
      .replaceAll('1822 582V698', '1990 582V698').replaceAll('1824 981V1069', '1990 981V1165')
      .replaceAll('M-30 258', 'M-190 258').replaceAll('1215 1069', '1261 1168')
      .replaceAll('M-30 222', 'M-190 222').replaceAll('L-30 289Z', 'L-190 289Z')
      .replaceAll('M-30 900', 'M-190 900').replaceAll('963-30 961Z', '963-190 961Z');
    if (underground) svg = svg
      .replace('M0 18L193', 'M-180 18L193').replace('1800 143V0H0Z M0 1004', '1980 143V-105H-180Z M-180 1004')
      .replace('1800 969V1050H0Z', '1980 969V1155H-180Z');
    if (city) svg = svg
      .replace('M0 270l126', 'M-180 270L0 270l126').replace('v303H0z', 'h180v303H-180z')
      .replace('M0 326q274', 'M-180 326L0 326q274').replace('v244H0z', 'h180v244H-180z')
      .replace('M-30 796q231', 'M-180 796L-30 796q231').replace('v300H-30z', 'h180v410H-180z')
      .replace('M-30 813q235', 'M-180 813L-30 813q235').replace('v251H-30z', 'h180v361H-180z')
      .replace('M-25 800q227', 'M-180 800L-25 800q227').replace('162 22 357-12"', '162 22 537-12"');
    const outer = group('expanded-atlas-landscape',
      path('M-190 -48C43 12 102-83 286-59S576-10 769-69 1054-29 1265-61 1630 38 1990-31V-115H-190Z', underground ? '#526358' : '#536757', 'opacity=".23"') +
      path('M-190 1118C14 1054 119 1126 287 1102S577 1153 744 1106 1039 1165 1244 1119 1539 1161 1719 1097 1870 1131 1990 1094V1165H-190Z', underground ? '#617264' : '#657767', 'opacity=".18"') +
      path('M-163 881Q-103 852-32 873M1841 953Q1902 929 1971 952M274 1095Q404 1078 502 1102M1351-57Q1476-32 1583-51', 'none', 'stroke="#aab49b" stroke-opacity=".12" stroke-width="2"'));
    // The city sheet's original paper lives inside a named group, so place a
    // full sheet behind it as well. IDs and original paths remain unchanged.
    svg = svg.replace('</defs>', `</defs><path d="M-180 -105H1980V1155H-180Z" fill="url(#${paper})"/>`)
      .replace('</svg>', outer + '</svg>');
    cache.set(key, svg);
    return svg;
  }
  G.HonroJourneyArt = Object.freeze({
    scene, atlas, bookAtlas, bookFrame, variants, layers, motionFrame,
    anchors: Object.freeze({
      fire: Object.freeze({ x: 800, y: 745, groundY: 765 }),
      signpost: Object.freeze({ x: 1370, y: 628, groundY: 769 }),
      gathering: Object.freeze({ x: 800, y: 760, left: 480, right: 1130 }),
      scene: Object.freeze({ width: 1600, height: 900 }),
      atlas: Object.freeze({ width: 1800, height: 1050 })
    })
  });
})(globalThis);
;await yieldIfNeeded();(function(G){'use strict';
// Metadata is bundled; image bodies are requested only by mount() after the
// selected act passes the journal's existing unlock checks. Keep two decoded
// nodes, reusing the node across selection redraws and journal revisits.
const cache=new Map();
const definition=act=>Number(act)===6?G.HonroAct6Journey?.map??null:G.HONRO_JOURNEY_MAPS?.acts?.find(item=>item.act===Number(act))||null;
function entry(act){const def=definition(act);if(!def)return null;let item=cache.get(act);if(item){cache.delete(act);cache.set(act,item);return item;}
 const image=new Image();image.className='journey-map-image';image.alt='';image.draggable=false;image.decoding='async';item={image,state:'loading'};cache.set(act,item);
 while(cache.size>2){const key=cache.keys().next().value;cache.delete(key);}
 item.ready=(async()=>{try{image.src=def.url||def.asset;await image.decode();item.state='ready';}catch{item.state='error';}return item;})();return item;
}
function mount(app){if(typeof G.Image!=='function')return;const host=G.document.querySelector('.journey-image-host'),status=G.document.querySelector('.journey-image-status'),act=app.journeyAct;if(!host||!definition(act))return;const item=entry(act);
 function paint(){if(app.screen!=='journey'||app.journeyAct!==act||!host.isConnected)return;if(item.state==='ready'){host.replaceChildren(item.image);if(status)status.hidden=true;}else if(item.state==='error'){if(status){status.hidden=false;status.innerHTML='지도를 불러오지 못했습니다. 길목은 계속 선택할 수 있습니다. <button data-action="journey-image-retry">다시 시도</button>';}}}
 paint();void item.ready.then(paint);
}
function retry(app){cache.delete(app.journeyAct);mount(app);}
G.HonroJourneyImages={definition,mount,retry,cacheInfo:()=>[...cache].map(([act,item])=>({act,state:item.state}))};
})(globalThis);
;await yieldIfNeeded();(function(G){'use strict';
const H=G.HONRO_CONTENT,C=G.HONRO_CORE,clone=x=>JSON.parse(JSON.stringify(x));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const data=()=>G.HonroJourneyContent;
function state(profile){const old=profile.honroJourney;if(!old||old.version!==1)profile.honroJourney={version:1,talked:{}};const s=profile.honroJourney;s.talked??={};return s;}
function location(profile){return data().next(profile)||data().ending;}
function active(profile){return profile.honroBattle||null;}
const hubEnabled=()=>!!G.HonroTopview?.ui3b&&!G.HONRO_EMBEDDED;
function canSuspend(profile,b=active(profile)){
 return hubEnabled()&&!!b&&hasRest(b.honroStage)&&!G.HonroSplitCampaign?.locked(profile)
  &&!profile.honroMapRestart&&!b.honroStory&&!['won','lost'].includes(b.phase);
}
function currentId(profile){return active(profile)?.honroStage||profile.honroJourney?.restStageId||data().next(profile)?.stageId||H.stages.at(-1).id;}
const {finalConsonant,towards}=G.HonroActionPrompts;
function together(name){return name+(finalConsonant(name)?'과':'와');}
function speakerId(cls){return H.hero[cls]?.name;}
const endStoryKey=()=>H.stages.at(-1).id>20?'end-'+H.stages.at(-1).id:'end';
function talkId(next,cls,profile){const end=G.HonroAct23V4ReviewedChapters?.restTalkId(profile,cls);if(end)return end;const reviewed=G.HonroAct23V4Reviewed?.talkId(next?.stageId,cls);if(reviewed)return reviewed;return `rest-talk-v1-${next?.stageId||endStoryKey()}-${cls}`;}
function restNext(app){return data().at(app.debugMode&&app.debugRestStage||state(app.profile).restStageId)||data().next(app.profile);}
function departureNext(app){return data().at(state(app.profile).departureStageId)||restNext(app);}
// Only an explicit debug rest selection may preview its authored optional lines.
function optionalLines(app,cls,id=restNext(app)?.stageId??null){const debugPreviewStage=app.debugMode&&app.debugRestStage===id?id:null;return data().optional(app.profile,id,cls,{debugPreviewStage});}
const stage=id=>H.stages.find(s=>s.id===Number(id));
const actOf=id=>stage(id)?.act||1;
const journal6=app=>G.HonroAct6Journey?.view(app)||null;
function actOpen(profile,act,debug=false){if(act===6)return G.HonroApp?.profile===profile&&!!journal6(G.HonroApp);const previous=H.stages.filter(s=>(s.act||1)===act-1);return H.stages.some(s=>(s.act||1)===act)&&(debug||act===1||!!profile.cleared[previous.at(-1)?.id]);}
function actPlaces(act){return data().places.filter(v=>actOf(v.stageId)===act);}
// Urgent direct links and the uninterrupted split expedition have no rest stop.
function hasRest(id){
 id=Number(id);
 const catalogue=G.HonroTopview?.campaignRests;
 if(catalogue&&Object.prototype.hasOwnProperty.call(catalogue,id))return !!catalogue[id];
 return !!data().at(id)&&data().transitionAfter(id-1)!=='direct'&&!(id>=25&&id<=28);
}
function resolveDestination(app,id){
 const target=Number(id),places=data().places;
 const accessible=place=>hasRest(place.stageId)&&(app.debugMode||unlocked(app.profile,place,false));
 const requested=data().at(target);
 const rest=requested&&accessible(requested)?requested:places.filter(place=>place.stageId<=target&&accessible(place)).at(-1);
 return {targetStageId:requested?.stageId??null,restStageId:rest?.stageId??null};
}
function hubId(app){const id=active(app.profile)?.honroStage||data().next(app.profile)?.stageId;return id?data().places.filter(v=>v.stageId<=id&&hasRest(v.stageId)).at(-1)?.stageId:null;}
function unspentGrowth(profile){return Object.keys(state(profile).newGrowth||{}).filter(cls=>{const h=profile.heroes[cls],cue=state(profile).newGrowth[cls];return h&&C.pointsLeft(h,cls)>0&&C.pointsSpent(h,cls)<cue.spent+cue.points;});}
function chapterLabel(place){const st=H.stages.find(s=>s.id===(place.stageId||H.stages.at(-1).id));return `${st?.act||1}막 ${st?.actStage||st?.id||1}장`;}
// Keep the authored scene roster in both modes. Debug recruitment is for
// preparation, practice and explicit party selection.
function restPeople(app){const p=app.profile,id=restNext(app)?.stageId??null,b=p.honroBattle?.honroStage===id?p.honroBattle:null;
 const version=b?.honroSplit?.version??(G.HonroSplitCampaign?.legacy(p,id)?1:G.HonroSplitCampaign?.version);
 const map=G.HONRO_PROJECT?.stages.find(m=>Number(m.metadata?.stageId)===Number(id));
 const authored=id>=24&&id<=28?G.HonroSplitCampaign.roster(id,version):map?.units?map.units.filter(u=>u.team==='player').map(u=>u.kind):map?.playerRoster;
 const units=b?.units?.filter(u=>u.side===0&&!u.summoned&&!u.enthrall);
 return (p.recruited||[]).filter(cls=>H.hero[cls]&&(!authored||authored.includes(cls))&&(!units||units.some(u=>u.cls===cls))).map(cls=>{const u=units?.find(u=>u.cls===cls),v=!u&&id>=24&&id<=28?p.honroSplitCampaign?.vitals?.[cls]:null;return{cls,incapacitated:!canSuspend(p,b)&&!!(u?(u.dead||u.hp<=0):v&&(v.dead||v.hp<=0))};});
}
function restDeparture(app,next){
 if(hubEnabled())return `<button class="primary rest-next" data-action="rest-departure" aria-label="출발${next?' · '+esc(chapterLabel(next)):''}">출발</button>`;
 const b=active(app.profile),resume=canSuspend(app.profile,b);
 const resumeButton=resume?`<button class="rest-resume ${b.honroStage===next?.stageId?'primary rest-next':''}" data-action="continue">전투 재개${b.honroStage===next?.stageId?'':` · ${esc(chapterLabel(data().at(b.honroStage)))}`}</button>`:'';
 if(!next)return resumeButton+'<button class="rest-next" disabled>다음 여정 준비 중</button>';
 const same=resume&&b.honroStage===next.stageId;
 const label=same?'처음부터 다시 걷기':hubEnabled()?(app.profile.cleared[next.stageId]?'다시 걷기':'출정'):'스테이지 진입';
 return resumeButton+`<button class="${same?'rest-restart':'primary rest-next'}" data-action="journey-enter" data-id="${next.stageId}" aria-label="${esc(label)} · ${esc(towards(next.place))}">${label}</button>`;
}
function openDeparture(app){
 if(app.screen!=='rest'||app.dialogue||app.ui2Rest?.view.hasAttribute('data-departing')||app.modal?.classList.contains('open'))return;
 const next=departureNext(app),b=active(app.profile),resume=canSuspend(app.profile,b);
 if(!resume){if(next)return requestLaunch(app,next.stageId,'next');return;}
 const destination=next?`${esc(chapterLabel(next))} · ${esc(next.place)}`:'다음 여정 준비 중';
 const saved=resume?`${esc(chapterLabel(data().at(b.honroStage)))}의 저장된 전투를 이어갑니다.`:'이어갈 수 있는 저장된 전투가 없습니다.';
 app.open(`<h2>출발</h2><p>${destination}</p><p>${saved}</p><div class="actions"><button data-action="close">취소</button><button data-action="continue"${resume?'':' disabled'}>이어하기</button><button class="primary" data-action="journey-enter"${next?` data-id="${next.stageId}"`:' disabled'}>새 출정</button></div>`,'journey-confirm');
}
function restMarkup(app){const p=app.profile,d=data(),next=restNext(app),place=next||d.ending,s=state(p),growth=unspentGrowth(p);
 // The signpost belongs to the displayed destination. A saved replay or an
 // explicit debug-map choice must not silently route it to another chapter.
 // Keep that snapshot until requestLaunch's existing confirmation is accepted.

 const positions={archer:[30,84],mage:[40,79],knight:[63,82],occultist:[73,78]};
 const heroes=restPeople(app).map(({cls,incapacitated})=>{const [x,y]=positions[cls]||[60,80],available=!incapacitated&&optionalLines(app,cls).length>0,unread=available&&!s.talked[talkId(next,cls,app.profile)];return `<button class="rest-person rest-${cls}" data-action="rest-talk" data-class="${cls}" ${available?'':'disabled aria-disabled="true"'} style="--person-x:${x}%;--person-y:${y}%" aria-label="${esc(together(speakerId(cls)))} 선택 대화${available?'':' 없음'}${unread?' · 새 대화':''}"><canvas width="220" height="300" data-rest-person="${cls}" aria-hidden="true"></canvas><span class="rest-person-label">${esc(speakerId(cls))}${incapacitated?'<small>전투불능</small>':''}${unread?'<i aria-hidden="true">···</i>':''}</span></button>`;}).join('');
 const actions=`<nav class="rest-actions" aria-label="쉼터에서 할 일"><button data-action="journey-book"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16"/></svg>여정첩</button>${place.stageId===1?'':'<button class="rest-training" data-action="training">허공터</button>'}${restDeparture(app,departureNext(app))}</nav>`;
 const departure=canSuspend(p)?`<div class="rest-journey-footer"><p class="rest-suspended" role="status">전투를 저장했습니다. 정비는 다음 새 전투에 적용됩니다.</p>${actions}</div>`:actions;
 return `<main class="screen rest-screen"><nav class="rest-screen-controls" aria-label="화면 조작">${app.screenControls(null)}</nav><section class="rest-landscape" aria-label="${esc(place.restName)}"><div class="rest-world"><div class="rest-background" aria-hidden="true">${G.HonroJourneyArt.scene(place.variant,place.layer,place.stageId).replace('preserveAspectRatio="xMidYMid slice"','preserveAspectRatio="xMidYMax slice"')}</div><div class="rest-people">${heroes}</div><button class="rest-fire${growth.length?' has-new-sp':''}" data-action="camp" aria-label="모닥불 · 모든 동행 능력치와 기예 준비${growth.length?' · 새 수련점 있음':''}"><span>모닥불</span>${growth.length?'<small>새 수련점 · 동행의 성장</small>':''}</button></div>${G.HonroClearReportUI?.rest(app)||''}<div class="rest-location"><span>${esc(chapterLabel(place))}</span><h1>${esc(place.restName)}</h1></div>${!next?`<div class="rest-ending"><strong>${esc(d.ending.endingTitle||'하늘 아래, 잠시 머무르다')}</strong><span>${esc(d.ending.nextText||'다음 여정은 준비 중입니다.')}</span></div>`:''}<button class="rest-center" type="button" data-rest-center aria-label="쉼터 시점을 모닥불로 되돌리기" hidden>모닥불로 ↩</button>${departure}</section><div id="dialogue-root"></div></main>`;
}
// Use the same cached pose-target renderer and idle clips as the battlefield.
// Rest actors have no engine units, combat timers, or saved progression state.
const restRenderers=new Map(),restActors={archer:['seol_o',1,0],mage:['damheo',1,.73],knight:['hwigyeom',-1,1.31],occultist:['sodan',-1,2.03]};
const reducedMotion=G.matchMedia?.('(prefers-reduced-motion: reduce)');
function drawActor(ctx,cls,time=0){const spec=restActors[cls];if(!spec)return;const [id,facing,phase]=spec;let renderer=restRenderers.get(id);if(!renderer){renderer=G.HonroVectorRig.createCanvasRenderer(G.HONRO_PARTY[id]);restRenderers.set(id,renderer);}renderer.draw(ctx,{height:102,facing,animation:'idle',time:Math.max(0,time)+phase});}
// Rest has its own bounded camera. No battlefield camera or save values change.
const REST_MIN_ZOOM=.9,REST_MAX_ZOOM=1.35;
// The camera must bound the painted panorama, not the viewport-sized wrapper.
// A tall phone covers the full SVG height; its hidden horizontal wings remain
// reachable at every zoom, including the deliberately limited .9 zoom-out.
function restGeometry(viewWidth,viewHeight){// Portrait phones: zoom the camp scene so people and fire fill the frame instead of the sky.
const portrait=viewHeight>viewWidth*1.25,height=viewHeight/REST_MIN_ZOOM*(portrait?1.24:1),artHeight=Math.max(1,height-140),width=Math.max(viewWidth/REST_MIN_ZOOM,artHeight*1600/900),scale=width/1600,dy=artHeight-900*scale;return{width,height,artHeight,scale,dy,ground:765*scale+dy,campWidth:viewWidth/REST_MIN_ZOOM,lift:portrait?viewHeight*.11:0};}
// Keep the established 1280px desktop composition (SVG scale 8/9): its
// 110x150 canvas becomes 123.75x168.75 in the panorama's 1600x900 units.
// Source foot y282/300 leaves 6% transparent space below the actual feet.
// Only artwork follows this scale; labels and tap targets keep CSS minima.
function layoutRest(){const scene=document.querySelector('.rest-landscape'),box=scene?.getBoundingClientRect?.();if(!box)return;const g=restGeometry(box.width,box.height),personHeight=168.75*g.scale;for(const [key,value]of Object.entries({width:g.width,height:g.height,ground:g.ground,'camp-width':g.campWidth,'person-width':123.75*g.scale,'person-height':personHeight,'person-foot-pad':personHeight*.06,'fire-gap':48.375*g.scale,'fire-height':102*g.scale,'fire-width':116*g.scale,lift:g.lift}))scene.style.setProperty(`--rest-${key}`,`${value}px`);scene._restCamera?.resize(box,g.width,g.height);}
function mountRestCamera(app,scene){const world=scene?.querySelector?.('.rest-world'),far=scene?.querySelector?.('[data-rest-backdrop]'),center=scene?.querySelector?.('[data-rest-center]');if(!world||!scene.addEventListener)return;
 const contacts=new Map();let moved=false,zoom=1,x=0,y=0,box,width,height,initial=true;
 const blocked=()=>app.screen!=='rest'||!!app.dialogue||!!app.modal?.classList.contains('open');
 const apply=()=>{const mx=Math.max(0,(width*zoom-box.width)/2),my=Math.max(0,(height*zoom-box.height)/2);x=Math.max(-mx,Math.min(mx,x));y=Math.max(-my,Math.min(my,y));world.style.transform=`translate(${x}px,${y}px) scale(${zoom})`;if(center)center.hidden=Math.abs(x)<box.width*.3&&Math.abs(y)<box.height*.2;if(far){const depth=G.HonroEnvironment.ACT1_FAR,unit=1600/(width*zoom);far.setAttribute('transform',`translate(${-x*unit*(1-depth.panX)} ${-y*unit*(1-depth.panY)})`);}};
 const cancel=()=>{if(contacts.size)moved=true;contacts.clear();scene.classList.remove('dragging');};
 scene._restCamera={resize(rect,w,h){box=rect;width=w;height=h;
  // First framing only: keep each place's landmarks, party and fire on phones.
  // Later resize/pan/zoom keeps the existing camera state and full bounds.
  if(initial){initial=false;if(box.width<=700&&scene.querySelector('[data-journey-art="stage1-painted"]')){zoom=1.12;x=Math.max(0,Math.min(112,box.width*.28,(box.width-126*zoom)/2-12));y=-Math.min(90,Math.max(0,(height*zoom-box.height)/2));}else if(box.width<=700&&scene.querySelector('[data-journey-art="stage2-painted"]')){zoom=1.08;x=Math.min(42,box.width*.1);y=-Math.min(65,Math.max(0,(height*zoom-box.height)/2));}else if(box.width<=700&&scene.querySelector('[data-journey-art="stage3-painted"]')){zoom=1.04;y=-Math.min(60,Math.max(0,(height*zoom-box.height)/2));}else if(box.width<=700&&scene.querySelector('[data-journey-art="stage4-painted"]')){zoom=.94;x=Math.max(0,Math.min(115,box.width*.3,(box.width-126*zoom)/2-12));y=-Math.min(55,Math.max(0,(height*zoom-box.height)/2));}else if(box.width<=700&&scene.querySelector('[data-journey-art="stage5-painted"]')){zoom=.96;x=Math.max(0,Math.min(98,box.width*.25,(box.width-126*zoom)/2-12));y=-Math.min(55,Math.max(0,(height*zoom-box.height)/2));}else if(box.width<=700&&scene.querySelector('[data-journey-art="stage6-painted"]')){zoom=.94;x=Math.min(35,box.width*.09);y=-Math.min(55,Math.max(0,(height*zoom-box.height)/2));}else if(box.width<=700&&scene.querySelector('[data-journey-art="stage7-painted"]')){zoom=.94;x=Math.max(0,Math.min(85,box.width*.22,(box.width-126*zoom)/2-12));y=-Math.min(55,Math.max(0,(height*zoom-box.height)/2));}else if(box.width<=700&&scene.querySelector('[data-journey-art="stage8-painted"]')){zoom=.94;x=Math.max(0,Math.min(85,box.width*.22,(box.width-126*zoom)/2-12));y=-Math.min(55,Math.max(0,(height*zoom-box.height)/2));}else if(box.width<=700&&scene.querySelector('[data-journey-art="stage9-painted"]')){zoom=.94;x=Math.max(0,Math.min(85,box.width*.22,(box.width-126*zoom)/2-12));y=-Math.min(55,Math.max(0,(height*zoom-box.height)/2));}else if(box.width<=700&&scene.querySelector('[data-journey-art="stage10-painted"]')){zoom=.94;x=Math.max(0,Math.min(85,box.width*.22,(box.width-126*zoom)/2-12));y=-Math.min(55,Math.max(0,(height*zoom-box.height)/2));}}
  cancel();apply();},cancel};
 layoutRest();
 const pinch=()=>{const [a,b]=contacts.values();return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,gap:Math.hypot(a.x-b.x,a.y-b.y)}:null;};
 const transform=(value,toX,toY,fromX=toX,fromY=toY)=>{const next=Math.max(REST_MIN_ZOOM,Math.min(REST_MAX_ZOOM,value)),cx=box.left+box.width/2,cy=box.top+box.height/2;x=toX-cx-(fromX-cx-x)*next/zoom;y=toY-cy-(fromY-cy-y)*next/zoom;zoom=next;apply();};
 scene.addEventListener('pointerdown',e=>{if(e.button!==0||blocked())return;if(!contacts.size)moved=false;if(e.target.closest('.rest-actions,.rest-location,.rest-ending,.rest-center')){if(contacts.size)moved=true;return;}contacts.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});(e.target.closest('button')||scene).setPointerCapture?.(e.pointerId);if(contacts.size>1){moved=true;scene.classList.add('dragging');}});
 scene.addEventListener('pointermove',e=>{const p=contacts.get(e.pointerId);if(!p)return;if(blocked()){cancel();return;}const before=pinch(),dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;if(before){const after=pinch();transform(zoom*Math.max(1,after.gap)/Math.max(1,before.gap),after.x,after.y,before.x,before.y);}else if(moved||Math.hypot(p.x-p.sx,p.y-p.sy)>6){moved=true;x+=dx;y+=dy;apply();}if(moved){scene.classList.add('dragging');e.preventDefault();}});
 const stop=e=>{if(e.type!=='pointerup'&&contacts.has(e.pointerId))moved=true;contacts.delete(e.pointerId);if(!contacts.size)scene.classList.remove('dragging');};
 for(const type of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(type,stop);
 scene.addEventListener('click',e=>{if((moved||contacts.size)&&e.detail!==0){e.preventDefault();e.stopPropagation();return;}if(e.target.closest('[data-rest-center]')&&!blocked()){cancel();x=0;y=0;zoom=1;apply();e.preventDefault();e.stopPropagation();}},{capture:true});
 scene.addEventListener('wheel',e=>{if(blocked()||e.target.closest('.rest-actions,.rest-location,.rest-ending,.rest-center'))return;e.preventDefault();if(contacts.size)return;const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?box.height:1);transform(zoom*Math.exp(-Math.max(-1000,Math.min(1000,delta))*.0014),e.clientX,e.clientY);},{passive:false});
}
// v010 full-cycle bounds: Hwigyeom hat reaches -123.454 at height 102.
// With foot y282 and 8px top margin, max uniform scale is 2.2194; use 2.21.
// All four keep one scale, their asset proportions, foot anchor and button box.
function drawPeople(time=0,canvases=document.querySelectorAll('canvas[data-rest-person]')){for(const cv of canvases){const ctx=cv.getContext('2d');ctx.clearRect(0,0,cv.width,cv.height);ctx.save();ctx.translate(110,282);ctx.scale(2.21,2.21);drawActor(ctx,cv.dataset.restPerson,time);ctx.restore();}}
function paintMotion(m,time){drawPeople(time,m.people);for(const {node,kind,phase}of m.art){const attrs=G.HonroJourneyArt.motionFrame(kind,time,phase);for(const [key,value]of Object.entries(attrs))node.setAttribute(key,value);}m.draws++;}
function stopMotion(app){app.restMotion?.scene?._restCamera?.cancel();app.restMotion=null;}
function startMotion(app){const time=app.restMotion?.time||0;stopMotion(app);if(G.HonroTopview?.usesRest3d?.(app))return;layoutRest();const scene=document.querySelector('.rest-landscape');if(!scene)return;mountRestCamera(app,scene);const m=app.restMotion={scene,time,age:0,draws:0,paused:!!document.hidden,reduced:!!reducedMotion?.matches,people:[...document.querySelectorAll('canvas[data-rest-person]')],art:[...scene.querySelectorAll('[data-rest-motion]')].map(node=>({node,kind:node.dataset.restMotion,phase:Number(node.dataset.restPhase)||0}))};paintMotion(m,m.reduced?0:m.time);}
// The App already owns one rAF. Reuse its clamped dt, retain DOM handles only
// while this rest screen exists, and redraw at 24 Hz (20 Hz on narrow screens).
// No second rAF, timers, observers or per-entry listeners need cancellation.
function frame(app,dt){const m=app.restMotion;if(app.screen!=='rest'){if(m)stopMotion(app);return;}if(!m||m.scene.isConnected===false){stopMotion(app);return;}if(app.dialogue||app.modal?.classList.contains('open'))m.scene._restCamera?.cancel();if(document.hidden){m.scene._restCamera?.cancel();m.paused=true;m.age=0;return;}const reduce=!!reducedMotion?.matches;if(reduce){if(!m.reduced)paintMotion(m,0);m.reduced=true;m.age=0;return;}if(m.paused||m.reduced){m.paused=false;m.reduced=false;m.age=0;return;}const step=Math.min(.06,Math.max(0,Number(dt)||0));m.time+=step;m.age+=step;const interval=G.innerWidth<=700?1/20:1/24;if(m.age+1e-9<interval)return;m.age=Math.max(0,m.age-interval*Math.floor((m.age+1e-9)/interval));paintMotion(m,m.time);}
function renderRest(app){app.root.innerHTML=restMarkup(app);startMotion(app);}
function showRest(app){
 if(G.HonroActEndings?.show(app))return;
 if(G.HonroTopview?.cteCampaign&&!active(app.profile)&&!restNext(app))return showBook(app,'end');
 if(!state(app.profile).restStageId&&G.HonroSplitCampaign?.redirectRest(app))return;
 app.stopBattle();app.close();app.training=false;
 const p=app.profile,s=state(p),b=active(p),next=data().next(p),suspended=canSuspend(p,b);
 if(!app.debugRestStage&&!s.restStageId&&!b&&s.pendingDirect&&next?.stageId===s.pendingDirect)return launch(app,s.pendingDirect,'next');
 const requested=app.debugMode&&app.debugRestStage||s.restStageId||s.departureStageId||b?.honroStage||next?.stageId;
 const destination=resolveDestination(app,requested);
 // The retained campaign's completed-journey panorama has no chapter ID.
 // It is not a missing 3D rest and must remain reachable by its ending CTA.
 if(!destination.restStageId&&(requested||next||b))return showBook(app,requested||'end');
 s.restStageId=destination.restStageId;
 if(destination.targetStageId!==destination.restStageId)s.departureStageId=destination.targetStageId;
 else if(s.departureStageId===destination.restStageId)delete s.departureStageId;
 if(app.debugMode)app.debugRestStage=destination.restStageId;
 if(!suspended){
  observeGrowth(app,b);
  if(!b)G.HonroProgression.recruitAtEntry(p,next?.stageId||0);
  G.HonroAct2.recruit(p);G.HonroProgression.repairRecruits(p);
 }
 app.screen='rest';
 if(!suspended)G.HonroEquipment.observe(app);
 for(const cls of Object.keys(s.newGrowth||{}))if(!unspentGrowth(p).includes(cls))delete s.newGrowth[cls];
 s.stageId=restNext(app)?.stageId||null;
 renderRest(app);app.persist();app.updateAudio();
 if(!suspended)nextStory(app);
 else if(s.story?.stageId===s.stageId)restoreStory(app);
}
function prelude(completed){if(G.HonroNarrativeCatalogue?.data.editorialVersion===2)return structuredClone(G.HonroStoryContent.mapScenes[completed]||[]);return (G.HonroStoryContent.mapScenes[completed]||[]).map(([who,text,meta={}])=>who==='서술'||meta.kind==='narration'?['설오',completed===0?'고개에 오르기 전에 주막에서 홍만의 소식을 물어봐야겠다.':text,{...meta,kind:'dialogue'}]:[who,text,meta]);}
// Only story handoffs that otherwise depend on optional talk are spoken on
// arrival. Keys are the *next* stage. A separate saved scene leaves all
// original arrival text, seen flags and cursors intact.
const arrivalTalk={
 3:[['설오','연실 씨가 일러 준 장부, 아직 나루에 있겠지요?'],['담허','있다면 그게 홍만이 마지막으로 남긴 길이겠지. 물에 젖기 전에 찾아보세.']],
 6:[['휘겸','먼저 온 사람들은 쉼터에 눕혔소. 다리 아래 운반대가 아직 못 올라왔소.'],['설오','걸을 수 없는 분들이군요. 다리 밑으로 내려가 길부터 열겠습니다.']],
 9:[['담허','폭포에서 줄 하나를 끊으니 옆 줄이 더 죄었지. 이번에는 혼을 나눠 받을 진부터 깔세.'],['휘겸','그동안 내가 앞을 막겠소. 받이진을 놓을 자리부터 짚어 주시오.']],
 11:[['설오','장부는 북문 뒤부터 비었습니다. 그래도 산길엔 발자국이 남았을지 모르죠.'],['소단','먼저 문밖 피난처부터 들러요. 어젯밤에 그 아래서 아직 사람 소리를 들었어요.'],['휘겸','좋소. 산길은 그분들을 안전한 곳에 모신 뒤에 오릅시다.']],
 14:[['휘겸','위쪽 돌집에 길찬이라는 사람이 있소. 아버지는 석문 밖에 계시고.'],['소단','아직 저기 등잔불이 켜져 있어요. 아버님이 무사하시다고 문밖에서 먼저 불러 봐요.']],
 16:[['설오','인양 손잡이가 부러진 줄 알았는데, 정으로 쪼아 낸 자국이었습니다.'],['담허','녹은 오래됐어도 자국은 새것이었네. 법당에 남은 분께 누가 길을 끊었는지 물어보세.']],
 17:[['담허','절의 옛 기록에 산길 돌림진과 같은 표식이 찍혀 있었네. 내 법맥에서 쓰던 획이야.'],['휘겸','그때 누가 인양축을 뽑았는지 살펴봅시다. 갇힌 이들을 못 꺼낸 까닭부터 알아야 하오.']],
 18:[['설오','축을 되끼우니까 인양틀이 곧장 돌았습니다. 안에서 벽을 두드릴 때도 움직일 수 있었다는 거죠.'],['휘겸','그 소리를 들으면서 축을 뽑았는지, 종지기한테 직접 묻겠소.']],
 21:[['담허','종에서 베껴 온 왕실 봉인과 날짜는 내가 갖고 있네. 문서고에 들면 장부부터 맞춰 보세.'],['휘겸','잠깐. 저 뒤집힌 수레 아래 사람이 있소. 장부는 그분부터 꺼낸 뒤에 찾읍시다.']],
 23:[['설오','호적에 어린아이들 이름까지 있었는데, 사건 보고에는 누가 살았는지 한 줄도 없었어요.'],['담허','그럼 관창 장부를 보세. 누가 무슨 짐을 받았는지는 보고서보다 꼼꼼히 적었을 게야.']],
 24:[['휘겸','표찰에 찍힌 건 우리 집 문장이오. 어릴 적 사당에서 보던 것이오.'],['설오','안으로 들어가 보시겠습니까?'],['휘겸','들어가겠소. 우리 선조가 저문골 일에 어떻게 얽혔는지 직접 봐야겠소.']],
 29:[['설오','저문골에서 무슨 일이 났는지 알고도 이 문서에 도장을 찍었군요.'],['휘겸','승인문과 은폐 기록은 내가 챙겼소. 물만 묻지 않게 해 주시오.'],['담허','이리 주게. 창고 뒤 봉인을 풀고 나면 한데 묶어 가세.']],
 30:[['설오','제 고향 사람들이 탔다는 배도 이 강을 따라 내려갔을까요?'],['소단','관아 장부에는 이름이 없었잖아요. 뱃길 끝에 가면 기억하는 분이 있을지도 몰라요.']],
 31:[['설오','강 건너 옛길이 끊겼으니 배를 댈 자리부터 찾아야겠군요.'],['휘겸','갈대 사이로 물길이 하나 보이오. 일행을 옮기기 전에 선착장 쪽이 안전한지 봅시다.']]
};
function arrivalConversation(profile,id){
 const terminal=id==null&&profile.cleared[50]?[['담허','날이 밝기 전에는 산문 안에서 쉬세.'],['소단','밖에서 올라오는 소리가 들려요. 종소리는 아니에요.']]:id==null&&profile.cleared[40]?[['휘겸','배는 묶어 두었소. 다친 분들이 내리는 것까지 보고 오리다.'],['설오','저도 부축하겠습니다. 도식 씨가 쉴 자리는 이쪽에 봐 뒀습니다.']]:[];
 const rows=id==null?terminal:arrivalTalk[id]||[],present=new Set((profile.recruited||[]).map(speakerId));
 if(!rows.length||rows.some(([who])=>!present.has(who)))return[];
 const storyId=`rest-arrival-talk-${id??'end-40'}`;
 return rows.map(([who,text],i)=>[who,text,{kind:'character',storyId,storyTitle:'모닥불 곁에서',rowId:`${storyId}:${i}`}]);
}
const arrivalTalkId=id=>`rest-arrival-talk-v1-${id??'end-40'}`;
const tavernArrival='rest-interlude-v1-1-tavern';
const stageArrivalId=stage=>stage===1&&G.HonroTopview?.cteCampaign?tavernArrival:`rest-interlude-v1-${stage??endStoryKey()}`;
const tavernLines=[
 ['설오','고향 사람들을 찾고 있습니다. 연목 나루에 홍만이라는 뱃사공이 있습니까?'],
 ['주모','예, 고개를 넘으면 나루예요. 홍만 씨 배는 거기서 물으면 금세 찾을 겁니다.'],
 ['주모','해 지기 전에 넘어요. 요새 들림이 잦아서, 쓰러진 짐승이 있어도 가까이 가면 안 돼요.'],
 ['설오','일러 주셔서 고맙습니다. 아직 볕이 있을 때 가겠습니다.'],
].map(([who,line],i)=>[who,line,{kind:'character',storyId:tavernArrival,storyTitle:'고개 아래 주막',rowId:`${tavernArrival}:${i}`}]);
function arrivalLines(profile,id,description=true,evidenceRevision=0){if(G.HonroNarrativeCatalogue?.data.editorialVersion===2)return data().required(profile,id)||[];const place=id==null?data().ending:data().at(id);let lines=data().required(profile,id)||[];if(evidenceRevision===1&&id>=21&&place?.restDescription)lines=lines.filter(row=>row[0]!=='서술');return description&&place?.restDescription?[["서술",place.restDescription,{storyId:lines[0]?.[2]?.storyId,storyTitle:lines[0]?.[2]?.storyTitle,kind:'narration',presentation:'inline',restDescription:true}],...lines]:lines;}
function startEntry(app,title){const id=`rest-interlude-v1-${app.stage.id}`,need=!app.profile.seen[id],context=need?(data().interlude?.(app.stage.id)||[]):[],lines=G.HonroObjectives.entry(app,{interlude:false});return G.HonroStory.start(app,[...(G.HonroStoryFraming?.arrival(app,context)||context),...lines],{title,after:'entry',journeyInterludeId:need?id:null});}
function restoreStory(app){if(G.HonroAct23V4ReviewedChapters?.restoreRest(app))return true;const saved=state(app.profile).story;if(!saved)return false;
 // A suspended battle can advance while an interrupted rest conversation is
 // still saved. Bind text to its original place; never regenerate a previous
 // place's dialogue from the new destination or let optional talk skip arrival.
 const nextStage=restNext(app)?.stageId??null,match=/^rest-(?:interlude|talk|arrival-talk)-v1-(\d+|end)(?:-|$)/.exec(saved.id||''),savedStage=saved.kind==='map'?(saved.completed>=H.stages.length?null:saved.completed+1):match?(match[1]==='end'?null:Number(match[1])):undefined;
 const completed=nextStage==null?H.stages.at(-1).id:nextStage-1,mapId=`map-story-v${G.HonroStoryContent.version}-${completed}`,arrivalId=stageArrivalId(nextStage);
 const requiredPending=nextStage===data().next(app.profile)?.stageId&&((!app.profile.seen[mapId]&&prelude(completed).length)||!app.profile.seen[arrivalId]&&(!(G.HonroAct23V4Reviewed?.provider?.(nextStage)?.enabled()||G.HonroAct23V4Reviewed?.enabledFor?.(nextStage))||arrivalLines(app.profile,nextStage).length>0)||!app.profile.seen[arrivalTalkId(nextStage)]&&arrivalConversation(app.profile,nextStage).length>0);
 if(savedStage!==nextStage||(saved.stageId!==undefined&&saved.stageId!==savedStage)||(saved.kind==='optional'&&requiredPending)){state(app.profile).story=null;app.persist();return false;}
 if(arrivalId===tavernArrival&&saved.kind==='arrival'&&saved.id!==tavernArrival){state(app.profile).story=null;return false;}
 let lines;if(saved.id===tavernArrival)lines=tavernLines;else if(saved.kind==='map')lines=prelude(saved.completed);else if(saved.kind==='optional')lines=optionalLines(app,saved.cls,nextStage);else if(saved.kind==='arrival-talk')lines=arrivalConversation(app.profile,nextStage);else lines=arrivalLines(app.profile,nextStage,saved.description===true,saved.evidenceRevision||0);if(!lines?.length){state(app.profile).story=null;return false;}return G.HonroStory.start(app,lines,{id:saved.id,index:saved.index||0,title:restNext(app)?.restName??location(app.profile).restName,after:'rest',restKind:saved.kind,restClass:saved.cls,restCompleted:saved.completed,restDescription:saved.description===true,restEvidenceRevision:saved.evidenceRevision||0});}
function nextStory(app){if(app.screen!=='rest'||app.dialogue||canSuspend(app.profile))return false;const next=restNext(app);
 if(state(app.profile).departureStageId&&state(app.profile).departureStageId!==next?.stageId)return false;
 if(stageArrivalId(next?.stageId)===tavernArrival&&!app.profile.seen[tavernArrival]&&G.HonroTopview.restReady?.(app)!==true)return false;
 if(!app.debugMode&&next?.stageId!==data().next(app.profile)?.stageId){const saved=state(app.profile).story;if(saved?.kind!=='optional')return false;return restoreStory(app);}if(restoreStory(app))return true;if(G.HonroAct23V4ReviewedChapters?.rest(app))return true;const p=app.profile,completed=next?next.stageId-1:H.stages.at(-1).id,mapId=`map-story-v${G.HonroStoryContent.version}-${completed}`,mapLines=prelude(completed);
 if(mapLines?.length&&!p.seen[mapId])return G.HonroStory.start(app,mapLines,{id:mapId,index:p.honroMapStory?.id===mapId?p.honroMapStory.index:0,title:location(p).restName,after:'rest',restKind:'map',restCompleted:completed});
 const stageId=next?.stageId??null,id=stageArrivalId(stageId);
 if(!p.seen[id]){const lines=id===tavernArrival?tavernLines:arrivalLines(p,stageId,true,p.honroEvidenceRevision||0);if(lines.length&&G.HonroStory.start(app,lines,{id,title:next?.restName??location(p).restName,after:'rest',restKind:'arrival',restDescription:true,restEvidenceRevision:p.honroEvidenceRevision||0}))return true;}
 const talkId=arrivalTalkId(stageId),talk=p.seen[talkId]?[]:arrivalConversation(p,stageId);
 return !!talk.length&&G.HonroStory.start(app,talk,{id:talkId,title:location(p).restName,after:'rest',restKind:'arrival-talk'});
}
function saveStory(app){if(app.screen!=='rest')return;const d=app.dialogue,s=state(app.profile);s.story=d?{id:d.id,index:d.index,kind:d.restKind,cls:d.restClass,completed:d.restCompleted,description:!!d.restDescription,evidenceRevision:d.restEvidenceRevision||0,stageId:restNext(app)?.stageId??null}:null;app.persist();}
function focusRestAction(app,selector){
 const focus=()=>app.root.querySelector(selector)?.focus({preventScroll:true});
 if(G.HonroMaintenance)requestAnimationFrame(focus);else focus();
}
function finishStory(app,d){
 if(app.screen!=='rest'||d.after!=='rest')return false;
 const s=state(app.profile);s.story=null;
 if(d.id===tavernArrival)app.profile.seen['rest-interlude-v1-1']=true;
 if(d.restKind==='optional'){
  s.talked[d.id]=true;app.persist();app.root.innerHTML=restMarkup(app);startMotion(app);
  focusRestAction(app,`[data-action="rest-talk"][data-class="${d.restClass}"]`);
  return true;
 }
 app.persist();
 if(!nextStory(app))focusRestAction(app,'.rest-screen [data-action="hero"], .rest-screen [data-action="camp"]');
 return true;
}
function talk(app,cls){if(app.screen!=='rest'||app.dialogue||!app.profile.recruited.includes(cls))return;const next=restNext(app),lines=optionalLines(app,cls,next?.stageId??null);if(lines?.length)G.HonroStory.start(app,lines,{id:talkId(next,cls,app.profile),title:`${(restNext(app)||data().ending).restName} · ${speakerId(cls)}`,after:'rest',restKind:'optional',restClass:cls});}
function status(profile,place){if(hubEnabled()){
 const id=place.stageId;
 if(active(profile)?.honroStage===id)return '저장된 전투';
 if(data().next(profile)?.stageId===id)return '다음 여정';
 if(profile.cleared[id])return '지나온 길';
 return '열린 길';
}if((active(profile)||data().next(profile))&&currentId(profile)===place.stageId)return active(profile)?'진행 중인 전투':'현재 길목';if(profile.cleared[place.stageId])return '지나온 길';return H.stages[place.stageId-1].requires.every(id=>profile.cleared[id])?'열린 길':'아직 닿지 않은 길';}
function unlocked(profile,place,debug=false){return debug||!!profile.cleared[place.stageId]||H.stages[place.stageId-1].requires.every(id=>!!profile.cleared[id]);}
const mapDefinition=act=>G.HonroJourneyImages.definition(act);
const mapAnchor=(act,id)=>mapDefinition(act)?.stages.find(s=>s.stageNumber===Number(id));
// Progression routes in native painting pixels; never emitted for a locked endpoint.
const progressRoutes={
 "1": [
  "M165 795 C205 775 245 732 280 714 S330 694 350 678",
  "M350 678 C350 711 394 716 424 741 S440 801 493 807 S539 819 565 823",
  "M565 823 C499 813 462 800 435 761 S386 723 403 685 C425 645 471 614 531 596 S579 548 599 506 C622 468 666 457 717 452 S806 428 862 393",
  "M862 393 C831 416 811 431 778 439 S734 448 717 452 C683 451 652 450 624 428 S603 350 588 308 S571 272 565 250",
  "M565 250 C571 289 596 334 603 376 S610 435 639 448 S692 447 717 452",
  "M717 452 C755 443 804 415 862 393 S919 389 957 383 S1023 364 1070 360",
  "M1070 360 C1121 370 1165 394 1176 422 S1268 475 1310 482 S1357 480 1380 478",
  "M1380 478 C1327 480 1238 455 1202 436 S1200 384 1217 353 C1237 323 1256 307 1265 277 S1279 242 1290 229",
  "M1290 229 C1301 212 1334 207 1354 190 S1374 154 1395 140"
 ],
 "2": [
  "M105 87 C192 111 270 133 356 142 S493 126 548 145 S649 173 715 151",
  "M715 151 C790 159 900 167 951 178 C953 208 911 227 860 235 S815 285 809 329 S795 382 806 417 S862 458 907 461",
  "M907 461 C949 484 959 506 919 507 S824 496 797 458 S777 414 754 410 C686 407 644 391 592 379 S522 381 481 398",
  "M481 398 C451 433 416 447 364 448 S323 431 307 409 S276 381 248 367 C215 349 158 336 130 314 C107 357 113 417 101 470 S111 571 158 594 S200 621 218 635",
  "M218 635 C263 604 297 613 332 631 S399 651 430 665 S472 693 487 731 C528 749 586 750 641 747",
  "M641 747 C692 754 725 776 746 802 S801 830 816 864 S855 913 885 928",
  "M885 928 C838 915 810 896 773 887 S680 872 624 861 S509 841 452 827 C368 808 276 792 224 824 S184 875 172 915 C164 956 109 972 87 1015 S82 1090 139 1137 C194 1161 254 1172 302 1162 S405 1129 455 1118",
  "M455 1118 C485 1139 550 1173 573 1222 S620 1310 693 1330",
  "M693 1330 C745 1336 793 1295 811 1251 S816 1162 842 1113 C862 1078 909 1062 953 1042 S937 971 885 928 C841 912 816 896 773 887 S680 872 624 861 S509 841 452 827 C368 808 276 792 224 824 S123 858 74 843 C45 786 55 697 86 653 S104 543 103 480 S117 366 91 269"
 ],
 "3": [
  "M148 810 C185 760 214 690 266 637 S318 536 346 445",
  "M346 445 C385 480 437 499 454 538 S435 632 431 698 S431 828 438 889",
  "M438 889 C480 867 505 811 496 753 S459 668 466 610 C473 540 485 473 520 421 S551 322 582 289 S606 246 620 223",
  "M620 223 C674 222 735 236 779 260 S797 319 774 349 C755 389 706 415 680 454 S622 494 620 532 C650 553 703 582 731 600",
  "M731 600 C690 578 649 556 620 532 C630 496 678 480 700 442 S746 389 774 349 C807 317 841 301 878 310 S954 315 1010 292",
  "M1010 292 C949 321 912 325 874 311 S802 321 774 349 C755 388 715 416 697 448 S643 495 620 532 C652 556 698 573 731 600 S843 632 874 668 C897 710 862 750 820 782",
  "M820 782 C863 754 900 715 874 668 S898 621 932 594 C961 560 975 527 1004 490",
  "M1004 490 C1051 510 1096 539 1108 580 S1105 669 1107 713 S1123 774 1128 811",
  "M1128 811 C1124 849 1085 854 1086 884 S1135 921 1142 948 C1103 973 1081 1004 1048 1029 S1001 1076 965 1090"
 ]
};
function routeMarkup(act,def,visible,profile,current){const ids=new Set(visible.map(v=>v.stageId));return `<svg class="journey-progress" viewBox="0 0 ${def.width} ${def.height}" aria-hidden="true">${(def.progressRoutes||progressRoutes[act]||[]).map((d,i)=>{const from=(act-1)*10+i+1,to=from+1;if(!ids.has(from)||!ids.has(to))return '';const state=profile.cleared[to]?'complete':to===current?'current':'next';return `<path class="progress-underlay" d="${d}" vector-effect="non-scaling-stroke"/><path data-from="${from}" data-to="${to}" class="progress-${state}" d="${d}" vector-effect="non-scaling-stroke"/>`;}).join('')}</svg>`;}
function bookRecords(app,id){
 const reviewed=G.HonroAct23V4Reviewed?.journals?.(app.profile,id)||[G.HonroAct23V4Reviewed?.journal(app.profile,id)].filter(Boolean),actions=(G.HonroClearReportUI?.journal(app,id)||'')+(G.HonroActEndings?.replayButton?.(app,id)||'')+reviewed.map(r=>`<p data-reviewed-row="${esc(r.rowId)}">${esc(r.text)}</p>`).join('');
 return actions?`<details class="journey-records"><summary aria-label="선택한 길목의 보고서와 막 엔딩 기록">기록</summary><div class="journey-record-menu">${actions}</div></details>`:'';
}
function book6Body(app,view,def){
 const visible=def.stages.filter(row=>row.stageNumber<=view.through), selected=visible.find(row=>row.stageNumber===app.journeySelection)||visible.at(-1);
 const reached=row=>!view.debug&&(view.finished||row.stageNumber<view.through);
 const isInterior=row=>row.realm==='무명사 안';
 const pins=visible.map(row=>{
  const id=row.stageNumber, here=id===view.current, passed=reached(row), picked=id===selected.stageNumber;
  return `<button type="button" class="journey-pin ${passed?'passed':''} ${here?'current':''} ${picked?'selected':''} ${isInterior(row)?'journey6-inner':'journey6-outer'}" data-action="journey-select" data-id="${id}" style="left:${row.x/def.width*100}%;top:${row.y/def.height*100}%;--label-side:${row.labelOffsetX}" aria-label="6막 ${id-50}장 ${esc(row.mapLabel)} · ${here?'현재 길목':passed?'지나온 길':view.debug?'선택 가능':'산문'}" aria-pressed="${picked}" ${here?'aria-current="location"':''}><i>${id-50}</i><span>${esc(row.mapLabel)}</span></button>`;
 }).join('');
 const routes=`<svg class="journey-progress" viewBox="0 0 ${def.width} ${def.height}" aria-hidden="true">${def.progressRoutes.slice(0,visible.length-1).map((d,i)=>{
  const from=visible[i],to=visible[i+1],cross=isInterior(from)!==isInterior(to);
  return `<path class="progress-underlay${to.stageNumber===60?' journey6-return-underlay':''}" d="${d}" vector-effect="non-scaling-stroke"/><path data-from="${from.stageNumber}" data-to="${to.stageNumber}" class="${reached(to)?'progress-complete':'progress-current'} ${cross?'journey6-fold':to.stageNumber===60?'journey6-return':isInterior(to)?'journey6-inside':'journey6-outside'}" d="${d}" vector-effect="non-scaling-stroke"/>`;
 }).join('')}</svg>`;
 const fog=view.debug||view.finished?'':`<svg class="journey-fog" viewBox="0 0 ${def.width} ${def.height}" aria-hidden="true"><defs><radialGradient id="journey6-reveal"><stop offset=".26" stop-color="black"/><stop offset="1" stop-color="black" stop-opacity="0"/></radialGradient><mask id="journey6-fog"><rect width="100%" height="100%" fill="white"/>${visible.map(v=>`<ellipse cx="${v.x}" cy="${v.y}" rx="285" ry="265" fill="url(#journey6-reveal)"/>`).join('')}</mask></defs><rect width="100%" height="100%" fill="#0a161a" opacity=".80" mask="url(#journey6-fog)"/></svg>`;
 const tags=(def.realms||[]).filter(r=>r.first<=view.through).map(r=>`<span class="journey6-realm ${r.first===51?'outside':'inside'}" aria-hidden="true" style="left:${r.x/def.width*100}%;top:${r.y/def.height*100}%">${esc(r.label)}</span>`).join('');
 const here=selected.stageNumber===view.current, short=view.debug?'검수 모드':view.readable?here?'현재 길목':view.finished?'여정 완료':'지나온 길':'이어가기 기록 확인 필요';
 // A destination's narrative annotation only becomes readable after the journey gets there.
 const note=reached(selected)?esc(selected.note):'';
 const action=view.debug?`<button class="primary" data-action="journey-travel" data-id="${selected.stageNumber}">진입</button>`:here?'<button class="primary" data-action="rest">쉼터에서 이어가기</button>':'';
 return {pins:tags+pins,routes,fog,details:`<div class="journey6-detail"><p>${esc(selected.realm)} · 6막 ${selected.stageNumber-50}장 · ${short}</p><h2>${esc(selected.mapLabel)}</h2>${note?`<p>${note}</p>`:''}</div>${action}`};
}
function bookDestination(app,selected,endSelected){
 const id=selected.stageId,rest=hasRest(id),floating=!!bookOverlay(app);
 const saved=active(app.profile)?.honroStage===id&&hubEnabled();
 const here=floating&&restNext(app)?.stageId===id&&hubEnabled();
 const label=saved?'전투 재개':endSelected||rest?'휴식터로':hubEnabled()&&app.profile.cleared[id]?'다시 걷기':'진입';
 const note=hubEnabled()&&!endSelected?[here?'현재 휴식터':null,status(app.profile,selected),rest?(here?null:'휴식터 있음'):'휴식 없이 이어지는 장입니다'].filter(Boolean).join(' · '):endSelected?'막 끝 · 휴식':status(app.profile,selected);
 const action=saved?'data-action="continue"':`data-action="journey-travel" data-id="${endSelected?'end':id}"`;
 const canEnter=!here||saved;
 const exitOnly=endSelected&&G.HonroTopview?.cteCampaign;
 return `<div><h2>${esc(selected.place)}</h2><p>${esc(note)}</p></div>${bookRecords(app,id)}${canEnter&&!exitOnly?`<button class="primary" ${action}>${label}</button>`:''}`;
}
function bookMarkup(app){
 const p=app.profile,d=data(),act=app.journeyAct||actOf(currentId(p)),def=mapDefinition(act),finished=!active(p)&&!d.next(p),allowed=actOpen(p,act,app.debugMode),places=allowed?actPlaces(act):[],visible=places.filter(v=>unlocked(p,v,app.debugMode)),endSelected=app.journeySelection==='end'&&finished&&act===actOf(d.ending.stageId);
 const special=act===6&&allowed&&def?book6Body(app,journal6(app),def):null;
 const selected=endSelected?d.ending:visible.find(v=>v.stageId===app.journeySelection)||null,current=currentId(p);
 const hub=bookOverlay(app)?restNext(app)?.stageId:null,latest=d.next(p)?.stageId,saved=active(p)?.honroStage;
 const pins=visible.map(v=>{const anchor=mapAnchor(act,v.stageId);if(!anchor)return '';const id=v.stageId,passed=!!p.cleared[id],here=id===(hubEnabled()?hub:current),picked=endSelected?id===d.ending.stageId:selected?.stageId===id;
   const resting=hubEnabled()&&hasRest(id),ongoing=hubEnabled()&&id===saved,next=hubEnabled()&&id===latest;
   const marks=resting||ongoing||next?`<b class="journey-pin-marks" aria-hidden="true">${resting?'♨':''}${next?' ◆':''}${ongoing?' ◉':''}</b>`:'';
   return `<button class="journey-pin ${passed?'passed':''} ${here?'current':''} ${picked?'selected':''}" data-action="journey-select" data-id="${v.stageId}" style="left:${anchor.x/def.width*100}%;top:${anchor.y/def.height*100}%;--label-side:${anchor.labelOffsetX<0?-1:1}" aria-label="${v.stageId}장 ${esc(anchor.mapLabel)} · ${status(p,v)}${here&&hubEnabled()?' · 현재 휴식터':''}${next&&ongoing?' · 다음 여정':''}${resting?' · 휴식터 있음':''}" aria-pressed="${picked}" ${here?'aria-current="location"':''}><i>${v.stageId}</i><span>${passed?'✓ ':''}${esc(anchor.mapLabel)}${marks}</span></button>`;}).join('');
 // Fog reveals only already-authorized places; no locked names, disabled pins,
 // or interactions are emitted. Art never grants progression permissions.
 const fog=allowed&&visible.length<places.length?`<svg class="journey-fog" viewBox="0 0 ${def.width} ${def.height}" aria-hidden="true"><defs><radialGradient id="journey-reveal"><stop offset=".3" stop-color="black"/><stop offset="1" stop-color="black" stop-opacity="0"/></radialGradient><mask id="journey-fog-mask"><rect width="100%" height="100%" fill="white"/>${visible.map(v=>{const a=mapAnchor(act,v.stageId);return `<ellipse cx="${a.x}" cy="${a.y}" rx="280" ry="240" fill="url(#journey-reveal)"/>`;}).join('')}</mask></defs><rect width="100%" height="100%" fill="#081416" opacity=".92" mask="url(#journey-fog-mask)"/></svg>`:'';
 const routes=allowed&&def?routeMarkup(act,def,visible,p,hubEnabled()?latest:current):'';
 const details=!selected?'<div><p>길목을 선택하세요.</p></div>':bookDestination(app,selected,endSelected);
 const tabs=Array.from({length:6},(_,i)=>{const n=i+1,implemented=n===6?!!G.HonroAct6Journey:H.stages.some(s=>(s.act||1)===n),open=actOpen(p,n,app.debugMode);return `<button data-action="journey-act" data-id="${n}" aria-pressed="${act===n}" aria-label="${n}막${!implemented?' · 준비 중':!open?' · 잠김':''}" ${open?'':'disabled'}><span>${n}막</span></button>`;}).join('');
 const floating=!!bookOverlay(app);
 const heading=floating?
  `<h1 id="journey-sheet-title">여정첩</h1><nav class="journey-acts" aria-label="막 선택">${tabs}</nav><button type="button" class="journey-close" data-journey-close aria-label="여정첩 닫기">×</button>`:
  `<button class="journey-exit" data-action="rest" aria-label="휴식터로 돌아가기" data-tooltip="휴식터로 돌아가기">‹</button><nav class="journey-acts" aria-label="막 선택">${tabs}</nav><button class="journey-fit" data-action="journey-fit" aria-label="지도 맞춤" aria-describedby="journey-help" data-tooltip="지도 맞춤 · 키보드: + / − 확대, 0 맞춤, 방향 키 이동">⛶</button>`;
 return `<main class="screen journey-screen journey-image-screen journey-act-${act}" ${floating?'role="dialog" aria-modal="true" aria-labelledby="journey-sheet-title"':''}><header class="journey-heading" aria-label="여정첩">${heading}<span id="journey-help" class="journey-sr-help">드래그·방향 키로 이동, 휠·두 손가락·더하기/빼기 키로 확대와 축소, 0 키로 지도 맞춤.</span></header><section class="journey-map-viewport" aria-label="${act}막 지리와 지나온 길">${special?`<aside class="journey6-legend"><strong>${esc(def.title)}</strong><span>실선 같은 공간 · 점선 접힌 길</span></aside>`:''}${allowed&&def?`<div class="journey-map-scroll" tabindex="0" aria-label="여정 지도" aria-describedby="journey-help"><div class="journey-map" style="--journey-zoom:${app.journeyZoom||1};aspect-ratio:${def.width}/${def.height}"><div class="journey-image-host" aria-hidden="true"></div>${special?.fog??fog}${special?.routes??routes}${special?.pins??pins}</div></div><p class="journey-image-status" role="status">지도를 불러오는 중입니다. 길목은 선택할 수 있습니다.</p>`:'<p>이전 막을 완료하면 지도가 열립니다.</p>'}</section><section class="journey-detail" aria-live="polite">${special?.details??details}</section></main>`;
}

const bookOverlay=app=>G.HonroMaintenance?app.root.querySelector('.journey-overlay'):null;
function closeBook(app,overlay){
 if(app.screen!=='journey'||app.modal.classList.contains('open'))return;
 overlay.querySelector('.journey-map-scroll')?._journeyCancel?.();
 const rest=overlay.previousElementSibling;
 app.screen='rest';
 overlay.remove();
 rest.inert=false;
 app.updateAudio();
 const trigger=overlay.returnFocus;
 (trigger?.isConnected?trigger:rest.querySelector('[data-action="journey-book"]'))?.focus({preventScroll:true});
}
function openBookOverlay(app){
 if(app.screen!=='rest'||!G.HonroMaintenance||!app.root.firstElementChild?.matches('.ui2-rest'))return;
 const rest=app.root.firstElementChild,overlay=document.createElement('div');
 overlay.className='journey-overlay';
 overlay.returnFocus=document.activeElement;
 rest.inert=true;
 app.root.append(overlay);
 if(hubEnabled())app.audio?.play?.('dialogue');
 overlay.addEventListener('click',event=>{
  if(event.target===overlay||event.target.closest('[data-journey-close]'))closeBook(app,overlay);
 });
 overlay.addEventListener('keydown',event=>{
  if(app.modal.classList.contains('open'))return;
  if(event.key==='Escape'){
   const records=overlay.querySelector('.journey-records[open]');
   if(records){records.open=false;records.querySelector('summary')?.focus();}
   else closeBook(app,overlay);
   event.preventDefault();event.stopPropagation();return;
  }
  if(event.key!=='Tab')return;
  const controls=[...overlay.querySelectorAll('button:enabled,summary,[tabindex="0"]')].filter(node=>node.getClientRects().length);
  const first=controls[0],last=controls.at(-1);
  if(event.shiftKey&&document.activeElement===first||!event.shiftKey&&document.activeElement===last){
   event.preventDefault();(event.shiftKey?last:first)?.focus();
  }
 });
}
function renderBook(app,focus=false){
 const host=bookOverlay(app)||app.root,actSelected=document.activeElement?.closest?.('[data-action="journey-act"]');
 host.innerHTML=bookMarkup(app);mountBook(app);
 if(focus)host.querySelector(actSelected?`[data-action="journey-act"][data-id="${app.journeyAct}"]`:'[data-journey-close]')?.focus({preventScroll:true});
}
function captureBook(app){
 if(app.screen!=='journey')return null;
 const viewport=document.querySelector('.journey-map-scroll'),overlay=bookOverlay(app);
 viewport?._journeyCancel?.();
 return {node:app.root.firstElementChild,overlay,act:app.journeyAct,layer:app.journeyLayer,selection:app.journeySelection,zoom:app.journeyZoom,left:viewport?.scrollLeft||0,top:viewport?.scrollTop||0,focus:document.activeElement};
}
function restoreBook(app,book){
 app.screen='journey';app.journeyAct=book.act;app.journeyLayer=book.layer;app.journeySelection=book.selection;app.journeyZoom=book.zoom;
 app.root.replaceChildren(...(book.overlay?[book.node,book.overlay]:[book.node]));
 layoutBook(app);G.HonroJourneyImages.mount(app);
 const viewport=document.querySelector('.journey-map-scroll');
 if(viewport){viewport.scrollLeft=book.left;viewport.scrollTop=book.top;}
 layoutLabels();book.focus?.focus?.({preventScroll:true});
 app.journeyInputAfter=performance.now()+350;app.updateAudio();
}
function layoutLabels(){
 const viewport=document.querySelector('.journey-map-scroll');if(!viewport?.getBoundingClientRect)return;const vr=viewport.getBoundingClientRect(),pins=[...viewport.querySelectorAll('.journey-pin')],placed=[];
 const overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
 const anchors=pins.map(pin=>{const r=pin.getBoundingClientRect();return {pin,x:r.left+r.width/2,y:r.top+r.height/2};});
 anchors.sort((a,b)=>Number(b.pin.classList.contains('selected'))-Number(a.pin.classList.contains('selected')));
 for(const a of anchors){const label=a.pin.querySelector('span'),w=label.offsetWidth,h=label.offsetHeight,left=[-24-w,-h/2],right=[24,-h/2],side=Number(a.pin.style.getPropertyValue('--label-side'));
  const candidates=[...(side<0?[left,right]:[right,left]),[-w/2,-26-h],[-w/2,26],[24,22],[-24-w,22],[24,-22-h],[-24-w,-22-h]];
  const visible=a.x>=vr.left&&a.x<=vr.right&&a.y>=vr.top&&a.y<=vr.bottom;
  let best=null;for(let [dx,dy] of candidates){
   // On the 6막 atlas a visible pin's label must fit before overlap scoring.
   // Otherwise a long label near the frame can be selected half offscreen.
   if(visible&&viewport.closest('.journey-act-6')&&w<=vr.width-8&&h<=vr.height-8){
    dx=Math.min(vr.right-4-w-a.x,Math.max(vr.left+4-a.x,dx));
    dy=Math.min(vr.bottom-4-h-a.y,Math.max(vr.top+4-a.y,dy));
   }
   const rect={left:a.x+dx,top:a.y+dy,right:a.x+dx+w,bottom:a.y+dy+h};let score=0;
   if(visible)score+=100*(Math.max(0,vr.left+3-rect.left)+Math.max(0,rect.right-vr.right+3)+Math.max(0,vr.top+3-rect.top)+Math.max(0,rect.bottom-vr.bottom+3));
   for(const b of anchors)score+=overlap(rect,{left:b.x-20,right:b.x+20,top:b.y-20,bottom:b.y+20})*10;
   for(const b of placed)score+=overlap(rect,b)*4;
   if(!best||score<best.score)best={dx,dy,rect,score};
  }
  label.style.transform=`translate(${best.dx}px,${best.dy}px)`;placed.push(best.rect);
 }
}
function layoutBook(app){const viewport=document.querySelector('.journey-map-scroll'),map=document.querySelector('.journey-map'),def=mapDefinition(app.journeyAct);if(!viewport||!map||!def)return;const base=Math.max(viewport.clientWidth||360,(viewport.clientHeight||400)*def.width/def.height,app.journeyAct===6?Math.min(800,Math.max(410,Math.round((viewport.clientHeight||650)*.70))):app.journeyAct===2?680:920);map.dataset.baseWidth=String(base);const minimum=Math.min(viewport.clientWidth/base,viewport.clientHeight*def.width/def.height/base);app.journeyZoom=Math.max(minimum,Math.min(1.8,app.journeyZoom||1));map.style.setProperty('--map-base-width',base+'px');map.style.setProperty('--journey-zoom',String(app.journeyZoom));layoutLabels();}
function revealBook(app){const viewport=document.querySelector('.journey-map-scroll'),map=document.querySelector('.journey-map'),id=app.journeySelection==='end'?data().ending.stageId:app.journeySelection,anchor=mapAnchor(app.journeyAct,id),def=mapDefinition(app.journeyAct);if(!viewport||!map||!anchor)return;viewport.scrollLeft=Math.max(0,map.offsetLeft+anchor.x/def.width*map.clientWidth-viewport.clientWidth/2);viewport.scrollTop=Math.max(0,map.offsetTop+anchor.y/def.height*map.clientHeight-viewport.clientHeight/2);layoutLabels();}
function zoomBook(app,zoom,clientX,clientY,fromX=clientX,fromY=clientY){
 if(app.screen!=='journey'||!Number.isFinite(zoom))return;
 const viewport=document.querySelector('.journey-map-scroll'),map=document.querySelector('.journey-map');if(!viewport||!map)return;
 const rect=map.getBoundingClientRect(),fx=(fromX-rect.left)/map.clientWidth,fy=(fromY-rect.top)/map.clientHeight;
 app.journeyZoom=zoom;layoutBook(app);const nextRect=map.getBoundingClientRect();
 viewport.scrollLeft+=nextRect.left+fx*map.clientWidth-clientX;viewport.scrollTop+=nextRect.top+fy*map.clientHeight-clientY;layoutLabels();
}
function fitBook(app){const viewport=document.querySelector('.journey-map-scroll'),map=document.querySelector('.journey-map'),def=mapDefinition(app.journeyAct);if(!viewport||!map||!def)return;const base=Number(map.dataset.baseWidth);zoomBook(app,Math.min(viewport.clientWidth/base,viewport.clientHeight*def.width/def.height/base),0,0);
 // Fitting the 6막 atlas means showing the full plate, not panning toward
 // the selected pin. Pin-label overflow can make a fitting atlas scrollable.
 if(app.journeyAct===6){viewport.scrollLeft=0;viewport.scrollTop=0;layoutLabels();return;}
 revealBook(app);}
function mountBook(app){
 const viewport=document.querySelector('.journey-map-scroll');if(!viewport||typeof viewport.addEventListener!=='function')return;
 layoutBook(app);G.HonroJourneyImages.mount(app);let labelFrame=0;viewport.addEventListener('scroll',()=>{if(!labelFrame)labelFrame=requestAnimationFrame(()=>{labelFrame=0;if(viewport.isConnected)layoutLabels();});});viewport._journeyResize=()=>{viewport._journeyCancel?.();layoutBook(app);revealBook(app);};
 viewport.addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey)return;const r=viewport.getBoundingClientRect();if(['+','=','-','0'].includes(e.key)){e.preventDefault();e.stopPropagation();if(e.key==='0')fitBook(app);else zoomBook(app,(app.journeyZoom||1)*(e.key==='-'?.85:1.18),r.left+r.width/2,r.top+r.height/2);}});
 const contacts=new Map();let moved=false,pinchZoom=1;viewport._journeyCancel=()=>{if(contacts.size)moved=true;contacts.clear();viewport.classList.remove('dragging');};
 const pinch=()=>{const [a,b]=contacts.values();return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,gap:Math.hypot(a.x-b.x,a.y-b.y)}:null;};
 viewport.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;if(!contacts.size)moved=false;
  contacts.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY});
  // Capture on the original pin so an unmoved touch still produces its normal
  // click. Capture keeps a drag alive when it leaves the map's visible edge.
  (e.target.closest('button')||viewport).setPointerCapture?.(e.pointerId);
  if(contacts.size===2)pinchZoom=app.journeyZoom||1;
  if(contacts.size>1){moved=true;viewport.classList.add('dragging');}
 });
 viewport.addEventListener('pointermove',e=>{
  const point=contacts.get(e.pointerId);if(!point)return;
  const before=pinch(),dx=e.clientX-point.x,dy=e.clientY-point.y;point.x=e.clientX;point.y=e.clientY;
  if(before){const after=pinch();pinchZoom*=Math.max(1,after.gap)/Math.max(1,before.gap);zoomBook(app,pinchZoom,after.x,after.y,before.x,before.y);}
  else if(moved||Math.hypot(point.x-point.startX,point.y-point.startY)>5){moved=true;viewport.classList.add('dragging');viewport.scrollLeft-=dx;viewport.scrollTop-=dy;}
 });
 const stop=e=>{if(e.type!=='pointerup'&&contacts.has(e.pointerId))moved=true;contacts.delete(e.pointerId);if(contacts.size>1)pinchZoom=app.journeyZoom||1;if(!contacts.size)viewport.classList.remove('dragging');};
 for(const type of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(type,stop);
 viewport.addEventListener('click',e=>{if(moved&&e.detail!==0){e.preventDefault();e.stopPropagation();}},{capture:true});
 viewport.addEventListener('wheel',e=>{
  e.preventDefault();if(!e.deltaY||contacts.size)return;
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?viewport.clientHeight:1);
  zoomBook(app,(app.journeyZoom||1)*Math.exp(-Math.max(-1000,Math.min(1000,delta))*.0014),e.clientX,e.clientY);
 },{passive:false});
}
function showBook(app,id,layer,act){
 if(G.HonroActEndings?.show(app))return;if(app.screen==='battle'&&app.engine)return requestRest(app);
 const d=data(),target=id==='end'?d.ending:d.at(+id)||d.at(app.journeySelection)||d.at(currentId(app.profile))||d.places[0];
 const six=journal6(app);
 act=Number(act)||(six&&!six.debug&&app.screen==='rest'?6:actOf(target.stageId));
 openBookOverlay(app);
 if(act===6&&six){
  if(app.screen==='rest')app.stopBattle();
  app.close();app.screen='journey';app.journeyAct=6;app.journeyLayer=null;app.journeyZoom=1;
  app.journeySelection=six.debug?((+id>=51&&+id<=60)?+id:51):six.current||six.through;
  renderBook(app,true);fitBook(app);app.updateAudio();return;
 }
 if(app.journeyAct===6)app.journeyZoom=1;
 if(!actOpen(app.profile,act,app.debugMode))act=1;
 const places=actPlaces(act),layers=[...new Set(places.map(v=>v.layer))];layer=layers.includes(layer)?layer:places.find(v=>v.stageId===target.stageId)?.layer||layers[0];
 app.stopBattle();app.close();app.screen='journey';app.journeyAct=act;app.journeyLayer=layer;app.journeyZoom??=1;
 const visible=places.filter(v=>unlocked(app.profile,v,app.debugMode));
 app.journeySelection=id==='end'&&!active(app.profile)&&!d.next(app.profile)&&act===actOf(d.ending.stageId)?'end':visible.some(v=>v.stageId===target.stageId)?target.stageId:visible[0]?.stageId||null;
 renderBook(app,true);revealBook(app);app.updateAudio();
}
function selectBook(app,id){if(app.screen!=='journey')return;
 if(app.journeyAct===6){
  const view=journal6(app),def=mapDefinition(6),q=Number(id),el=document.querySelector('.journey-map-scroll');
  if(!view||q>view.through||!def?.stages.some(row=>row.stageNumber===q))return;
  const pos=[el?.scrollLeft||0,el?.scrollTop||0];app.journeySelection=q;
  renderBook(app);
  const viewport=document.querySelector('.journey-map-scroll');if(viewport){[viewport.scrollLeft,viewport.scrollTop]=pos;layoutLabels();}
  app.root.querySelector(`[data-action="journey-select"][data-id="${q}"]`)?.focus?.({preventScroll:true});return;
 }
 const place=id==='end'?data().ending:data().at(+id);if(!place||actOf(place.stageId)!==app.journeyAct||!actOpen(app.profile,app.journeyAct,app.debugMode)||!unlocked(app.profile,place,app.debugMode))return;app.journeySelection=!active(app.profile)&&!data().next(app.profile)&&place.stageId===data().ending.stageId?'end':+id;renderBook(app);revealBook(app);document.querySelector(`[data-action="journey-select"][data-id="${id}"]`)?.focus?.({preventScroll:true});}
function canTravel(app,id){const place=data().at(id);return !!place&&actOpen(app.profile,actOf(id),app.debugMode)&&unlocked(app.profile,place,app.debugMode);}
function discardBattle(app){
 // The caller has explicit approval. Persist growth before severing both live
 // and serialized combat, so a later autosave/page reload cannot resurrect it.
 const b=app.engine&&!app.training&&!app.customMap?app.engine.b:active(app.profile);
 app.stopBattle();observeGrowth(app,b);
 if(!app.profile.honroGrowth&&b?.honroGrowth?.ledger)app.profile.honroGrowth=clone(b.honroGrowth.ledger);
 app.profile.honroBattle=null;delete app.profile.honroCampPending;delete app.profile.honroMapRestart;
 if(b?.honroSplit)G.HonroSplitCampaign.restartForMap(app.profile,b.honroStage,b.honroSplit);
 delete state(app.profile).pendingDirect;app.honroRouteRetry=null;app.dirty=false;app.persist();
}
function launch(app,id,kind){
 // App.launch commits the new battle after mounting. Keep the previous
 // snapshot present through preparation and growth reconciliation.
 if(hubEnabled()){
  app.close();
  const commit=()=>{app.pendingJourneyLaunch=null;app.launch(id);app.journeyInputAfter=performance.now()+400;};
  if(!G.HonroTopview?.beginRestDeparture?.(app,id,kind,commit))commit();
  return;
 }
 if(G.HonroCampaignEntry?.defer(app,id,()=>launch(app,id,kind)))return;
app.pendingJourneyLaunch=null;delete state(app.profile).pendingDirect;delete state(app.profile).restStageId;const split=app.profile.honroSplitCampaign;if(split&&!split.finished&&id!==split.stage&&id!==split.nextStage)delete app.profile.honroSplitCampaign;app.launch(id);app.journeyInputAfter=performance.now()+400;if(app.engine&&!app.training){app.engine.b.honroJourneyReplay=kind==='replay';app.profile.honroBattle=clone(app.engine.b);app.persist();}}
function travel(app,id){if(app.screen==='journey'&&id==='end'&&app.journeySelection==='end'&&!data().next(app.profile)&&!active(app.profile))return requestMove(app,{action:'rest',id:null});if(app.screen!=='journey'||+app.journeySelection!==Number(id)||!canTravel(app,id))return;if(hasRest(id))return hubEnabled()?enterRest(app,Number(id)):requestMove(app,{action:'rest',id:Number(id)});return requestLaunch(app,id,app.profile.cleared[id]?'replay':'next');}
function returnFromPractice(app){
 const hub=app.practiceHub;
 if(!hub||!app.practiceProfile)return app.showTitle();
 // Return to the displayed hub without running its arrival and save hooks again.
 app.stopBattle();app.close();app.practiceHub=null;app.cls=hub.cls;app.restReturnView=hub;
 app.screen='rest';renderRest(app);app.updateAudio();
}
function enterRest(app,id){app.journeyInputAfter=performance.now()+400;app.close();const s=state(app.profile),destination=resolveDestination(app,id);s.restStageId=destination.restStageId;s.departureStageId=destination.targetStageId;if(app.debugMode){app.debugRestStage=destination.restStageId;app.prepareDebugCamp();}showRest(app);}
function debugOpening(app){
 if(!app.debugMode||app.screen!=='title')return false;
 return G.HonroCampaignStills?.openFresh(app,()=>{
  const p=app.profile,s=state(p);
  p.honroBattle=null;p.saved=null;p.lastStage=1;p.mapNode=1;
  delete p.honroMapRestart;delete p.honroActEnding;delete p.honroMapStory;
  delete p.honroCampPending;delete s.story;delete s.pendingDirect;
  G.HonroTopview?.rearmDebugHints?.(app);
  enterRest(app,1);
 },{debugReplay:true});
}
function titleRestStage(app){
 const p=app.profile,j=p.honroJourney??{},b=active(p);
 if(canSuspend(p,b)){
  const selected=j.story?.stageId??j.restStageId;
  return hasRest(selected)&&canTravel(app,selected)?selected:b.honroStage;
 }
 return resolveDestination(app,j.restStageId||hubId(app)).restStageId;
}
function requestRest(app){
 if(G.HonroActEndings?.show(app))return;
 if(G.HonroCampaignStills?.openFresh(app,()=>requestRest(app)))return;
 if(hubEnabled()&&!app.training&&!app.customMap){
  const p=app.profile,b=app.engine?.b||active(p),s=state(p);
  if(p.honroMapRestart||b&&!canSuspend(p,b)&&!app.debugMode){
   if(app.screen==='battle')return app.showTitle();
   return app.continue();
  }
  if(!b&&app.screen==='title'){
   if(s.pendingDirect&&s.pendingDirect===data().next(p)?.stageId)return launch(app,s.pendingDirect,'next');
   if(s.restStageId)return showRest(app);
  }
  if(canSuspend(p,b)){
   if(!['title','battle'].includes(app.screen))return showRest(app);
   const selected=app.screen==='title'?(s.story?.stageId??s.restStageId):null;
   return enterRest(app,hasRest(selected)&&canTravel(app,selected)?selected:b.honroStage);
  }
 }
 // Practice/custom maps own no campaign battle; returning preserves their
 // protected owner. A later explicit campaign entry still asks to replace it.
 if(app.training||app.customMap||G.HONRO_EMBEDDED)return showRest(app);
 if(['rest','camp','journey'].includes(app.screen)&&!active(app.profile))return showRest(app);
 // A cleared chapter can leave an uninterrupted direct handoff in the save.
 // Resume it before choosing an older hub, which would mask pendingDirect.
 if(app.screen==='title'&&!active(app.profile)&&state(app.profile).pendingDirect&&state(app.profile).pendingDirect===data().next(app.profile)?.stageId)return showRest(app);
 return requestMove(app,{action:'rest',id:hubId(app)});
}
function requestMove(app,move){
 if(G.HonroActEndings?.show(app))return;
 const b=app.engine&&!app.training?app.engine.b:active(app.profile);
 if(move.action==='launch'&&app.screen==='rest'&&!canSuspend(app.profile,b))return executeMove(app,move);
 if(b){
  app.pendingJourneyLaunch={...move,session:b.session,profile:app.profile,returnMenu:app.screen==='battle'&&app.modalKind==='pause-dialog'?'pause':null};
  if(hubEnabled()&&move.action==='launch'){
   const destination=data().at(move.id),saved=data().at(b.honroStage);
   app.open(`<h2>${esc(destination.place)} · 새 전투</h2><p>${esc(saved?.place||'현재 장')}의 저장된 전투 진행을 잃습니다. 성장과 완료 기록은 유지됩니다.</p><div class="actions"><button data-action="cancel-journey-launch">취소</button><button class="primary" data-action="confirm-journey-launch">새로 시작</button></div>`,'journey-confirm');
   app.pendingJourneyLaunch={...move,session:b.session,profile:app.profile};
   return;
  }
  const returning=move.action==='rest';
  app.open(`<h2>${returning?'휴식터로 돌아갈까요?':'스테이지에 진입할까요?'}</h2><p>진행 중인 전투는 초기화됩니다. ${returning?'휴식터로 돌아가시겠습니까?':'새 전투를 시작하시겠습니까?'}</p><p>성장과 완료 기록은 유지됩니다.</p><div class="actions"><button data-action="cancel-journey-launch">취소</button><button class="primary" data-action="confirm-journey-launch">${returning?'돌아가기':'새로 시작'}</button></div>`,'journey-confirm');return;
 }
 executeMove(app,move);
}
function executeMove(app,move){if(move.action==='rest')return enterRest(app,move.id);return launch(app,move.id,move.kind);}
function requestLaunch(app,id,kind='next'){
 id=Number(id);if(!['rest','camp','journey'].includes(app.screen)||!canTravel(app,id))return;
 kind=app.profile.cleared[id]?'replay':'next';
 if(hubEnabled()){
  if(!G.HonroSplitCampaign.allowLaunch(app,id,false))return;
  return requestMove(app,{action:'launch',id,kind});
 }
 if(G.HonroCampaignEntry?.defer(app,id,()=>requestLaunch(app,id,kind)))return;
 requestMove(app,{action:'launch',id,kind});
}
function confirmLaunch(app){
 const pending=app.pendingJourneyLaunch;if(!pending)return;
 const b=app.engine&&!app.training?app.engine.b:active(app.profile);
 if(pending.profile!==app.profile||b?.session!==pending.session){app.pendingJourneyLaunch=null;if(pending.returnMenu==='pause')app.pause();else app.close();app.notify('저장된 전투가 바뀌었습니다. 이동할 곳을 다시 골라 주세요.');return;}
 // Load first; a failed/cancelled load leaves the approved snapshot intact.
 if(pending.action==='launch'&&G.HonroCampaignEntry?.defer(app,pending.id,()=>confirmLaunch(app)))return;
 if(hubEnabled()&&pending.action==='launch'){
  if(!canTravel(app,pending.id)||!G.HonroSplitCampaign.allowLaunch(app,pending.id,false))return;
  return launch(app,pending.id,pending.kind);
 }
 app.pendingJourneyLaunch=null;discardBattle(app);executeMove(app,pending);
}
function observeGrowth(app,b){
 if(!b||b.honroJourneyReplay||app.debugMode&&!G.HonroTopview?.cteCampaign||b.honroCustom||app.training)return;
 const s=state(app.profile),session=b.session||`${b.honroStage||app.stage?.id}:${JSON.stringify(b.startXP||{})}`;
 if(s.growthObserved?.session!==session)s.growthObserved={session,earned:{}};
 const observed=s.growthObserved.earned,cues=s.newGrowth??={};
 for(const cls of app.profile.recruited){const h=app.profile.heroes[cls],xp=b.startXP?.[cls];if(!h||!Number.isFinite(xp))continue;const total=C.pointsEarned(b.heroes?.[cls]||h),previous=observed[cls]??C.pointsEarned({xp}),earned=Math.max(0,total-previous),left=C.pointsLeft(h,cls),spent=C.pointsSpent(h,cls),remaining=cues[cls]?Math.max(0,cues[cls].spent+cues[cls].points-spent):0;observed[cls]=Math.max(previous,total);if(earned&&left)cues[cls]={stageId:b.honroStage||app.stage?.id,spent,points:Math.min(left,remaining+earned)};}
}
function recordOutcome(app,won){const b=app.engine?.b;observeGrowth(app,b);if(!won||b?.honroJourneyReplay)return;const next=data().next(app.profile),s=state(app.profile);if(next?.stageId===app.stage.id+1&&data().transitionAfter(app.stage.id)==='direct')s.pendingDirect=next.stageId;else delete s.pendingDirect;}
function resultLabel(app){if(app.customMap)return '원래 여정으로 돌아가기';const splitLabel=G.HonroSplitCampaign?.resultLabel(app);if(splitLabel)return splitLabel;if(app.engine?.b.phase==='lost')return '쉼터로 돌아가기';const next=data().next(app.profile);return app.engine?.b.honroJourneyReplay?'여정첩으로':next&&next.stageId===app.stage.id+1&&data().transitionAfter(app.stage.id)==='direct'?`${towards(next.place)} 이어 걷기`:'다음 쉼터로';}
function resultContinue(app){G.HonroRouteBranches?.continueFrom(app);if(G.HonroSplitCampaign?.resultContinue(app))return;if(!app.engine||!app.done)return;const b=app.engine.b,won=b.phase==='won',id=app.stage.id,replay=b.honroJourneyReplay;app.engine=null;app.profile.honroBattle=null;const s=state(app.profile);delete s.restStageId;delete s.departureStageId;app.close();if(won)app.debugRestStage=null;if(replay)return hubEnabled()&&b.honroJourneyReplayHub?enterRest(app,b.honroJourneyReplayHub):showBook(app,id);const next=data().next(app.profile);if(won&&next?.stageId===id+1&&data().transitionAfter(id)==='direct')return launch(app,next.stageId,'next');if(!won){delete s.pendingDirect;return enterRest(app,id);}return showRest(app);}
G.HonroRestJourney={state,hubEnabled,canSuspend,location,active,currentId,towards,chapterLabel,actOpen,actOf,hasRest,resolveDestination,restNext,departureNext,openDeparture,travel,requestRest,titleRestStage,debugOpening,arrivalLines,unspentGrowth,observeGrowth,mountRestCamera,startEntry,restMarkup,restPeople,drawPeople,drawActor,restGeometry,layoutRest,startMotion,stopMotion,frame,showRest,nextStory,saveStory,finishStory,talk,bookMarkup,showBook,selectBook,captureBook,restoreBook,zoomBook,fitBook,revealBook,requestLaunch,confirmLaunch,recordOutcome,resultLabel,resultContinue,returnFromPractice};
})(globalThis);
;await yieldIfNeeded();(function(G){'use strict';
// Mobile hit haptics: a short pulse when a player-side attack really removes
// enemy HP or shield in the live battle. Presentation only; never battle state.
const C=G.HONRO_CORE,P=C?.Engine?.prototype;
if(!P||typeof P.hurt!=='function'||P.hurt.honroHaptics)return;
const PULSE_MS=12,INTERVAL_MS=100;let last=-Infinity;
function enabled(){
 const app=G.HonroApp;if(app?.profile?.settings?.haptics===false)return false;
 const nav=G.navigator,doc=G.document;
 if(typeof nav?.vibrate!=='function'||doc?.visibilityState==='hidden')return false;
 // Chromium rejects (and logs) vibrate() before the first user gesture.
 return nav.userActivation?.hasBeenActive!==false;
}
function pulse(){
 const now=G.performance?.now?.()??Date.now();if(now-last<INTERVAL_MS||!enabled())return;
 last=now;try{G.navigator.vibrate(PULSE_MS);}catch{}
}
const hurt=P.hurt;
P.hurt=function(u,amount,owner,direct,p,source,damageSource,...rest){
 // Skill previews and route probes run their own engines; only the live one buzzes.
 if(G.HonroApp?.engine!==this||!u||u.side!==1||(damageSource&&damageSource!=='normal'))return hurt.apply(this,arguments);
 const src=this.unit?.(owner),before=(u.hp||0)+(u.shield||0),out=hurt.apply(this,arguments);
 try{if(src?.side===0&&!src.enthrall&&!src.honroAlly&&(u.hp||0)+(u.shield||0)<before)pulse();}catch{}
 return out;
};
P.hurt.honroHaptics=true;
G.HonroHitHaptics={pulse,enabled,interval:INTERVAL_MS,duration:PULSE_MS};
})(globalThis);
;await yieldIfNeeded();(function(G){'use strict';
const C=G.HONRO_CORE,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Local engraved insignia share a filled silhouette and fine inset cuts.
const marks={
 sound:'<path d="M4 12h6l7-6v20l-7-6H4Z"/><path d="M21 11a7 7 0 0 1 0 10m3-14a12 12 0 0 1 0 18" fill="none" stroke="currentColor" stroke-width="1.8"/>',
 play:'<path d="M16 3l9 5v12l-9 9-9-9V8Z"/><path class="cut" d="m16 9 4 4-4 8-4-8Z"/>',
 aim:'<circle cx="16" cy="16" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 2h2v10h-2Zm0 18h2v10h-2ZM2 15h10v2H2Zm18 0h10v2H20Z"/>',
 records:'<path d="M6 4h19v23H8a3 3 0 0 1-3-3V7a3 3 0 0 1 1-3Z"/><path class="cut" d="M10 9h11m-11 5h11m-11 5h8M8 23h17"/>',
 bow:'<path d="M23 3C17 2 14.5 5.5 16 9C17.5 12 11 12.5 10 16C11 19.5 17.5 20 16 23C14.5 26.5 17 30 23 29" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M23 3V29" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="m8.8 13.2 3.4.8v4l-3.4.8Z"/>',
 settings:'<path d="M10 3H18L22 7V29H10Z"/><path class="cut" d="M18 4V8H21M13 11l4-1-2 5 3 2-5 3 4 2-3 4"/>',
 retry:'<path d="M25 6v9H15l4-4c-9-4-14 4-9 10 2 3 6 3 10 1l3 3C12 33 1 23 5 13 7 7 14 4 22 8Z"/><path class="cut" d="M10 27 5 29M25 19l3 2"/>',
 rest:'<path d="M17 2c3 8-2 9 2 13l3-5c7 9 3 15-5 16-11 0-14-8-7-14-1 5 2 6 3 6 3-5-2-7 4-16ZM5 26l23 4 1-3-23-4Z"/><path d="m6 30 22-5-1-3-22 5Z"/>',
 frame:'<path d="M3 3h10v3H6v7H3ZM19 3h10v10h-3V6h-7ZM3 19h3v7h7v3H3ZM26 19h3v10H19v-3h7Z"/>'
};
const insignia=name=>`<svg class="menu-insignia" viewBox="0 0 32 32" aria-hidden="true">${marks[name]||marks.bow}</svg>`;
function fullscreen(){
 const active=!!G.document?.fullscreenElement;
 const available=active||!!(G.document?.fullscreenEnabled&&G.document.documentElement.requestFullscreen);
 return `<button type="button" class="fullscreen-setting" data-action="fullscreen" aria-pressed="${active}" ${available?'':'disabled'}><span>${insignia('frame')}전체화면</span><b data-fullscreen-label>${active?'나가기':available?'켜기':'지원 안 됨'}</b></button><p class="menu-status" data-fullscreen-status role="status">${available?'':'이 브라우저에서는 전체화면을 지원하지 않습니다.'}</p>`;
}
function header(title,back){return `<header class="menu-header">${back?`<button class="menu-back" data-action="${back}" aria-label="뒤로">‹</button>`:''}<h2 id="menu-title">${title}</h2><button class="menu-close" data-action="close" aria-label="닫기" data-tooltip="현재 창을 닫고 돌아갑니다." data-shortcut="Escape">×</button></header>`;}
function shell(app,title,body,{back,kind='settings-dialog'}={}){app.open(`<div class="menu-fixed">${header(title,back)}</div><div class="menu-body">${body}</div>`,kind);}
const settingMarks={sound:'sound',screen:'frame',play:'play',pace:'play',controls:'aim',camera:'frame',guidance:'records',practice:'bow',records:'records',debug:'settings'};
function row(page,title,description){return `<button class="menu-row menu-route" data-action="settings-page" data-id="${page}">${insignia(settingMarks[page])}<span><strong>${title}</strong><small>${description}</small></span><b aria-hidden="true">›</b></button>`;}
const group=(title,rows)=>`<section class="menu-group"><h3>${title}</h3>${rows}</section>`;
function toggle(key,title,value,id='setting-'+key){return `<div class="setting"><label for="${id}">${title}</label><input id="${id}" type="checkbox" data-setting="${key}" ${value?'checked':''}></div>`;}
function select(key,title,values,value){return `<div class="setting"><label for="setting-${key}">${title}</label><select id="setting-${key}" data-setting="${key}">${values.map(([k,n])=>`<option value="${k}" ${String(value)===String(k)?'selected':''}>${esc(n)}</option>`).join('')}</select></div>`;}
function volume(key,title,value,min=0,max=1){return `<div class="volume-setting"><label for="setting-${key}">${title}<output data-volume-for="${key}">${Math.round(value*100)}%</output></label><input type="range" id="setting-${key}" data-setting="${key}" min="${min}" max="${max}" step=".05" value="${value}"></div>`;}
function profileFailure(reason){return({'archive-verify':'지형 개편 전 원본의 저장 확인에 실패했습니다. 기존 기록을 유지합니다. 저장 공간을 확보한 뒤 다시 읽어 주세요.', 'archive-storage':'지형 개편 전 원본을 안전하게 보관하지 못했습니다. 기존 기록을 유지합니다. 저장소 권한·공간을 확인한 뒤 다시 읽어 주세요.',read:'저장소에서 기록을 읽지 못했습니다.',parse:'기록의 JSON을 읽지 못했습니다.',format:'혼로 기록 형식이 올바르지 않습니다.',version:'이 기록 버전은 지원하지 않습니다.',migration:'기록 이관을 마치지 못했습니다.',write:'기록을 저장하지 못했습니다. 기존 기록은 유지됩니다.',absent:'저장된 기록이 없습니다. 새 여정은 확인 후 시작해 주세요.',embedded:'Playtest에서는 일반 기록을 교체하지 않습니다.'})[reason]||'기록을 복구하지 못했습니다. 기존 기록은 유지됩니다.';}
function recoveryBody(app){const state=app.profileStore.state;return `<p role="status">${profileFailure(state.reason)} 저장과 일반 여정 진입을 잠갔습니다.</p><p class="menu-note">원본은 덮어쓰지 않습니다. 설정 변경은 이번 화면에만 적용됩니다.</p><button class="menu-row" data-action="profile-retry">다시 읽기</button><button class="menu-row" data-action="profile-original" ${state.hasOriginal?'':'disabled'}>읽어둔 원본 그대로 내보내기</button>${state.hasOriginal?'':'<p class="menu-note">원본을 읽지 못해 내보낼 수 없습니다.</p>'}`;}
function archiveBody(app){const a=app.profileStore.archives?.();if(!a?.ok)return a?.reason?'<p class="menu-note">지형 개편 전 보관함을 읽지 못했습니다. 저장소 권한을 확인해 주세요.</p>':'';if(!a.items.length)return '';return '<h3>지형 개편 전 원본</h3><p class="menu-note">이 브라우저에 원본 그대로 보관했습니다. 새 지형에서 이전 전투를 자동 복원하지 않습니다. 브라우저 데이터 삭제 시 사라지므로 파일도 보관해 주세요.</p>'+a.items.map((a,i)=>{const m=a.metadata;return '<button class="menu-row" data-action="profile-map-archive" data-id="'+esc(a.key)+'">개편 전 원본 '+(i+1)+' JSON 내보내기<small>'+(m?esc(m.stage)+'장 · 지도 버전 '+esc(m.fromRevision??'미기록')+' → '+esc(m.toRevision):'이전 기록')+'</small></button>';}).join('')+'<p class="menu-note">다운로드 시작은 파일 보관 완료를 뜻하지 않습니다. 파일을 직접 확인해 주세요.</p>';}
function recovery(app){shell(app,'기록 복구·관리',recoveryBody(app)+archiveBody(app)+'<button class="menu-row" data-action="import">기존 기록 파일 가져오기</button><hr><button class="menu-row danger" data-action="newgame">새 여정 시작</button>',{kind:'profile-recovery'});}
function controlSettings(s){
 const {controlRanges}=G.HonroProfileStore;
 return volume('aimTurnScale','조준 회전 속도',s.aimTurnScale??1,...controlRanges.aimTurnScale)
  +volume('chargeRateScale','발사 충전 속도',s.chargeRateScale??1,...controlRanges.chargeRateScale)
  +'<button class="menu-row" data-action="settings-control-reset">조준·충전 속도 기본값</button>';
}
function fieldDiagnostics(app,s){
 if(!(app.scene?.world3d??G.HonroTopview?.world3d))return toggle('debugTerrainOutline','지형 윤곽선 표시',s.debugTerrainOutline===true,'terrain-outline-setting');
 return toggle('debugWorldHitboxes','캐릭터 공격 피격체',s.debugWorldHitboxes===true)
  +toggle('debugWorldCollision','지형·오브젝트 충돌체',s.debugWorldCollision===true)
  +toggle('debugWorldImpact','예상·실제 착점 및 피해 범위',s.debugWorldImpact===true);
}
function settings(app,page='root'){
 if(!app.modalKind?.startsWith('settings'))app.settingsEntry=app.screen==='battle'?'pause':app.screen;
 if(app.practiceProfile&&['records','debug'].includes(page))page='root';
 app.settingsPage=page;const s=app.profile.settings;let title='설정',body='';
 if(page==='root')body=row('play','플레이','난이도 · 전투 속도 · 조작')+row('screen','화면','전체화면 · 방향 · 미니맵')+row('sound','소리','효과음 · 배경음악 · 진동')+(app.practiceProfile
  ?'<p class="menu-note">허공터 설정은 이번 수련에만 적용합니다.</p>'
  :row('records','기록·관리','저장 파일 · 새 여정 · 디버그')+(app.profileStore.locked?'<p class="menu-note">기록 복구 전에는 설정을 저장하지 않습니다.</p>':''));
 if(page==='sound'){title='소리';body=group('효과음',toggle('sound','효과음 켜기',s.sound)+volume('volume','효과음 음량',s.volume??.55)+'<button data-action="sound-test">효과음 들어보기</button>')+group('배경음악',toggle('music','배경음악 켜기',s.music!==false)+volume('musicVolume','배경음악 음량',s.musicVolume??.65))+group('진동',toggle('haptics','타격 진동',s.haptics!==false)+'<p class="menu-note">진동을 지원하는 기기에서 적용됩니다.</p>');}
 if(page==='screen'){title='화면';body=group('화면 모드',fullscreen()+select('orientation','화면 방향',[['auto','자동'],['landscape','가로'],['portrait','세로']],s.orientation||'auto')+'<p class="menu-note">방향 잠금은 기기와 브라우저의 지원 범위에서 적용됩니다.</p>')+group('전장 표시',toggle('minimapVisible','미니맵 표시',s.minimapVisible!==false,'minimap-setting'));}
 if(page==='play'){title='플레이';body=row('pace','전투 규칙','난이도 · 아군과 적군의 행동 속도')+(G.HonroTopview
  ?row('controls','조준 입력','조준 방식 · 회전과 충전 속도')+row('camera','전투 시점','자동 전환 · 포격 카메라 · 투사체 추적'):'')
  +(app.practiceProfile?row('practice','허공터 표시','피격체 · 충돌체 · 착점'):G.HonroTopview?.ui3b?row('guidance','조작 안내','상황별 안내 · 다시 배우기'):'')
  +(app.engine?'<button class="menu-row" data-action="settings-help">현재 목표와 조작 보기 <b>›</b></button>':'');}
 if(page==='pace'){title='전투 규칙';const speeds=[1,1.25,1.5,2,3,4].map(n=>[n,'×'+n]);body=group('난이도',select('difficulty','전투 난이도',Object.entries(C.DIFFICULTIES).map(([k,v])=>[k,v.name]),s.difficulty)+'<p class="menu-note">현재 전투에도 바로 적용됩니다.</p>')+group('행동 속도',select('playerSpeed','아군',speeds,s.playerSpeed||1)+select('speed','적군',speeds,s.speed||1));}
 if(page==='controls'){title='조준 입력';body=group('입력 감도',controlSettings(s));}
 if(page==='camera')title='전투 시점';
 if(page==='guidance')title='조작 안내';
 if(page==='practice'&&app.practiceProfile){title='허공터 표시';body=group('검수 표시',fieldDiagnostics(app,s));}
 if(page==='records'){title='기록·관리';body=(app.profileStore.locked?recoveryBody(app):'')+archiveBody(app)+'<h3>기록 파일</h3><button class="menu-row" data-action="export">JSON 기록 내보내기</button>'+(app.debugMode?'':'<button class="menu-row" data-action="import">JSON 기록 가져오기</button>')+'<hr><h3>주의해서 사용하세요</h3>'+(app.debugMode?'':'<button class="menu-row danger" data-action="newgame">새 여정 시작</button>')+(G.HONRO_EMBEDDED?'':row('debug','검수 모드','일반 기록과 분리된 검수 여정'));}
 if(page==='debug'){if(app.profileStore.locked)return recovery(app);if(G.HONRO_EMBEDDED)return settings(app,'records');title='디버그';body=group('여정 전환',toggle('debugMode','디버그 모드',app.debugMode,'debug-mode-setting')+'<p class="menu-note">1장 처음부터 또는 여정첩의 장소를 선택할 수 있습니다. 디버그 진행과 장착은 이 브라우저의 별도 기록에 저장됩니다. 기록 파일 내보내기에는 일반 기록이 담깁니다.</p>')+(app.debugMode?group('검수 표시',fieldDiagnostics(app,s)):'') +(app.debugMode&&app.screen==='title'&&G.HonroTopview?.cteCampaign&&!G.HonroSplitCampaign.locked(app.profile)
  ?group('타이틀에서 시작','<button class="menu-row" data-action="debug-opening">1장 처음부터</button><button class="menu-row" data-action="training">허공터</button>'):'')+(G.HonroActEndings?.debugControls(app)||'');}
 if(page==='debug'&&G.HonroTopview?.mapEditorUrl)body+=group('지도 제작',`<a class="menu-row" href="${esc(G.HonroTopview.mapEditorUrl)}" target="_blank" rel="noopener">맵에디터 열기 ↗</a><p class="menu-note">새 탭에서 편집합니다. 파일 → 1막 지도 열기로 시작하고 F5로 전투를 시험하세요. 저장은 파일로 보존하며 공개 게임에 자동 반영되지 않습니다.</p>`);
 shell(app,title,body,{back:page==='root'?null:'settings-back'});
}
function pause(app){const practice=app.practiceProfile,hub=app.practiceHub;
 const journey=G.HonroRestJourney?.hubEnabled(),direct=journey&&!practice&&!G.HonroRestJourney.canSuspend(app.profile,app.engine?.b);
 const exit=practice?(hub?['practice-return','rest','휴식터로 돌아가기']:['title','rest','타이틀로 돌아가기'])
  :direct?['title','rest','저장하고 타이틀로']:['rest','rest',G.HonroAct6Journey?.debugBattle?.(app)?'여정첩으로':'휴식터로 가기'];
 shell(app,'잠시 머무르기',`<div class="pause-seal" aria-hidden="true"><span></span>${insignia('bow')}<span></span></div><div class="pause-menu">${[['close','bow','계속하기'],['settings','settings','설정'],['retry-menu','retry','다시 걷기'],exit].map(([action,mark,label],i)=>`<button class="${i===0?'primary':''}" data-action="${action}">${insignia(mark)}<span><strong>${label}</strong></span><i aria-hidden="true">◆</i></button>`).join('')}</div>`,{kind:'pause-dialog'});}
function retry(app){const b=app.engine?.b,segment=G.HonroStakeCrossing.active(b)&&(G.HonroStakeCrossing.current(b)||G.HonroStakeCrossing.flexible(b));shell(app,'다시 걷기',(segment?'<button class="menu-row" data-action="retry-confirm" data-id="segment">현재 구간 다시 걷기</button>':'')+'<button class="menu-row" data-action="retry-confirm" data-id="battle">전투 처음부터</button><p class="menu-note">성장 기록은 유지됩니다. 다시 걸을 구간을 선택하세요.</p>',{back:'pause',kind:'pause-retry'});}
function confirm(app,type,returnTo){const from=returnTo??(app.modalKind==='profile-recovery'?'profile-recovery':type==='import'||type==='newgame'||type==='recover'?'settings-records':'retry-menu');app.menuConfirmation={type,from};const title={recover:'다시 읽은 기록을 가져올까요?',import:'기록을 교체할까요?',newgame:'새 여정을 시작할까요?',segment:'현재 구간을 다시 걸을까요?',battle:'전투를 처음부터 걸을까요?'}[type];const detail={recover:'다시 읽은 기록은 정상입니다. 확인하면 이 기록을 저장하고 여정을 엽니다. 취소하면 잠금과 원본을 유지합니다.',import:'파일을 선택해 가져오면 현재 기록 전체를 교체합니다. 취소하거나 파일을 읽지 못하면 현재 기록을 유지합니다.',newgame:'현재 여정과 성장·완료 기록을 모두 지웁니다.',segment:'현재 구간의 출발 체크포인트와 자원으로 돌아갑니다.',battle:'진행 중인 전투를 초기화합니다. 성장과 완료 기록은 유지됩니다.'}[type];shell(app,title,`<p>${detail}</p><div class="actions"><button data-action="menu-cancel">취소</button><button class="${type==='newgame'?'danger':'primary'}" data-action="menu-confirm">${type==='import'?'파일 선택':type==='newgame'?'기록 지우고 시작':'계속'}</button></div>`,{back:'menu-cancel',kind:'menu-confirm'});}
function back(app){if(app.modalKind==='settings-dialog'){if(!app.settingsPage||app.settingsPage==='root')return closeSettings(app);const parent={debug:'records',pace:'play',controls:'play',camera:'play',guidance:'play',practice:'play'}[app.settingsPage]||'root';const child=app.settingsPage;settings(app,parent);app.modal.querySelector(`[data-action="settings-page"][data-id="${child}"]`)?.focus({preventScroll:true});return;}if(app.modalKind==='settings-help')return settings(app,'play');if(app.modalKind==='pause-retry')return app.pause();if(app.modalKind==='menu-confirm')return cancel(app);return false;}
function closeSettings(app){if(app.settingsEntry==='pause'&&app.screen==='battle')return app.pause();app.close();}
function cancel(app){const pending=app.menuConfirmation;app.menuConfirmation=null;app.profileStore.cancelRetry();if(pending?.from==='title')return app.close();if(pending?.from==='profile-recovery')return recovery(app);if(pending?.from==='retry-menu')return retry(app);settings(app,'records');}
G.HonroMenuUI={profileFailure,recovery,fullscreen,header,shell,settings,pause,retry,confirm,back,closeSettings,cancel};
})(globalThis);
;await yieldIfNeeded();(function(G){'use strict';
const R=G.HonroClearReport,C=G.HONRO_CORE,H=G.HONRO_CONTENT;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=v=>(+(v||0).toFixed(1)).toLocaleString('ko-KR',{maximumFractionDigits:1}),duration=v=>`${Math.floor(v/60)}:${String(Math.floor(v%60)).padStart(2,'0')}`;
const name=cls=>H.hero[cls]?.name||cls;
const actions={'action:defend':'방어 · 숨 고르기','action:item':'물품 사용','unknown':'기예 미상','action:npc-heal':'동맹 회복'};
const skillName=id=>C.SKILLS[id]?.name||actions[id]||id;
const metrics=(rows,cls='report-metrics')=>`<dl class="${cls}">${rows.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
function growthRows(r){return [...r.order,...R.ALL.filter(cls=>!r.order.includes(cls)&&(r.xp[cls]?.combat+r.xp[cls]?.settlement+r.xp[cls]?.reunion+(r.xp[cls]?.recovered||0))>0)];}
function growth(r){return `<div class="report-growth" aria-label="동행별 실제 경험치와 경지">${growthRows(r).map(cls=>{
 const x=r.xp[cls];if(!x)return `<p>${esc(name(cls))} · 경험치 기록 없음</p>`;
 const before=C.levelOf(x.before),after=C.levelOf(x.last),up=after>before,paid=x.combat+x.settlement+x.reunion,cap=after===C.MAX_LEVEL,value=cap?1:Math.max(0,x.last-C.xpAtLevel(after)),max=cap?1:C.xpToNext(after);
 return `<div class="report-growth-row" data-report-growth="${cls}"><div><strong>${esc(name(cls))}</strong><span>경지 ${before} → ${after}${up?'<b class="report-level-up">경지 상승</b>':''}</span><b>XP +${n(paid)}</b></div><progress value="${value}" max="${max}" aria-label="${esc(name(cls))} 경지 ${after} 경험치 진행"></progress><small>${cap?'최대 경지 30':`${n(value)} / ${n(max)}`}${r.partial?' · 기록 시작 이후':''}${!r.order.includes(cls)?(r.reunionStages?' · 합류 정산':' · 미참전 수령'):''}${x.recovered?' · 과거 성장 복구 +'+n(x.recovered)+' XP (이번 보상 제외)':''}</small></div>`;
 }).join('')}</div>`;}
function summary(r,joined=[]){if(!r)return '<p>이 클리어의 보고서 기록이 없습니다.</p>';
 const p=r.partial?'기록 이후 ':'';
 return `<section class="clear-summary" aria-label="클리어 요약">${r.partial?'<p class="report-partial">부분 기록 · 이전 전투 수치는 복원하지 않았습니다.</p>':''}${metrics([['활성 전투 시간',p+duration(r.seconds)],['진행 턴',`${r.rounds}턴`],['적 처치',p+n(r.counts.kills)],['아군 전투 불능',p+n(r.counts.knockouts)]],'clear-summary-grid')}${growth(r)}${joined.length?`<p class="report-note report-joined">${joined.map(x=>esc(name(x.cls))+' 합류 · 경지 '+x.level).join(' / ')}<br>합류 경지 맞춤은 XP 보상과 별도입니다.</p>`:''}${r.deferred?'<p class="report-note">분할 조사 보상은 합류할 때 정산됩니다. 지금은 실제 받은 XP만 표시합니다.</p>':''}${r.reunionStages?`<p class="report-note">${r.reunionStages[0]}–${r.reunionStages[1]}장 합류 정산 포함 · 이번 장 전투 성과와 별도 지급</p>`:''}</section>`;
}
function totals(h){return metrics([['가한 피해',n(h.damage)],['받은 피해',n(h.received)],['처치',n(h.kills)],['유효 회복',n(h.healing)]]);}
function skills(h){const entries=Object.entries(h.skills);if(!entries.length)return '<p class="report-note">기록된 기예 사용·효과가 없습니다.</p>';
 return `<table class="report-skills"><caption class="visually-hidden">기예별 전투 기록</caption><thead><tr><th scope="col">기예</th><th scope="col">사용</th><th scope="col">피해</th><th scope="col">처치</th><th scope="col">회복</th></tr></thead><tbody>${entries.map(([id,s])=>`<tr><th scope="row">${esc(skillName(id))}</th><td>${s.usesKnown&&s.uses?n(s.uses):'—'}</td><td>${n(s.damage)}</td><td>${n(s.kills)}</td><td>${n(s.healing)}</td></tr>`).join('')}</tbody></table>`;
}
function detail(r){
 const otherNames={environment:'환경',npc:'동맹 NPC',enemy:'적',unresolved:'출처 미상',unknown:'출처 미상',friendly:'아군 오사',objects:'목표물·시설',summons:'소환체',otherHealing:'그 밖의 회복'};
 const other=Object.entries(r.other).filter(([,v])=>Object.values(v).some(n=>n>0));
 return `<div class="report-shell"><header class="report-header"><div><small>${r.stage}장 · ${esc(C.DIFFICULTIES[r.difficulty]?.name||r.difficulty||'여정')}${r.scope!=='campaign'?' · '+esc({debug:'디버그',practice:'허공터',custom:'사용자 맵'}[r.scope]||r.scope):''}</small><h2 id="clear-report-title">상세 보고서</h2></div><button type="button" class="report-close" data-action="close" aria-label="보고서 닫기">×</button></header><div class="report-body" tabindex="0" aria-labelledby="clear-report-title"><p class="report-intro">활성 ${duration(r.seconds)} · ${r.rounds}턴${r.retries?` · 구간 재도전 ${r.retries}회`:''}</p>${r.partial?'<p class="report-partial">부분 기록입니다. 기록 시작 전 피해·회복·시전·경험치는 알 수 없습니다. 아래 수치는 관측 이후입니다.</p>':''}<h3>동행 합계</h3>${totals(r.totals)}<p class="report-note">적 보호막 흡수 ${n(r.totals.shield)} · 아군 보호막 흡수 ${n(r.totals.shieldReceived)} · HP와 별도</p><h3>참전 동행</h3>${r.order.map(cls=>`<section class="report-hero" data-report-hero="${cls}"><h4>${esc(name(cls))}</h4>${totals(r.heroes[cls])}<details><summary>기예별 기록 보기</summary>${skills(r.heroes[cls])}<p class="report-note">사용은 실제 시전 횟수입니다. 지속·소환·상시 효과의 별도 시전이 없거나 시작 전 시전은 —로 표시합니다.</p></details></section>`).join('')}<section class="report-xp-detail"><h3>실제 성장 지급</h3>${growth(r)}<ul>${growthRows(r).map(cls=>{const x=r.xp[cls];return `<li>${esc(name(cls))} · 전투 +${n(x.combat)} · 클리어 +${n(x.settlement)}${r.reunionStages?` · ${r.reunionStages[0]}–${r.reunionStages[1]}장 합류 +${n(x.reunion)}`:''}${x.recovered?' · 과거 성장 복구 +'+n(x.recovered)+' (이번 보상 제외)':''}</li>`;}).join('')}</ul>${r.deferred?'<p>남은 분할 조사 보상은 합류 때 실제 지급됩니다.</p>':''}<p class="report-note">합류 경지 맞춤은 보상에서 제외합니다. 최대 경지는30이며 실제 보존된 XP만 표시합니다.</p></section>${other.length?`<section><h3>별도 기록</h3><ul class="report-other">${other.map(([key,v])=>`<li><strong>${esc(otherNames[key]||key)}</strong> · 피해 ${n(v.damage)} · 받은 피해 ${key==='npc'&&r.npcDamageRevision!==1?'미집계':n(v.received)} · 처치 ${n(v.kills)} · 회복 ${n(v.healing)} · 보호막 ${n(v.shield)}</li>`).join('')}</ul></section>`:''}${r.missing.length?`<details><summary>출처 ID를 확인할 수 없는 기록</summary><p class="report-note">${r.missing.map(esc).join(', ')}</p></details>`:''}<section class="report-method"><h3>기록 기준</h3>${r.npcDamageRevision!==1?'<p>이전 형식의 NPC 받은 피해는 미집계입니다.</p>':r.npcDamagePartial?'<p>NPC 받은 피해는 집계 보완 후 관측한 값이며, 이전 피해는 포함하지 않습니다.</p>':''}<p>실제로 변한 HP만 기록합니다. 초과 피해·초과 회복·성장 및 장 전환의 체력 보정은 제외합니다. 목표물·소환체·환경·동맹 NPC·오사는 동행 성과와 분리합니다.</p><p>구간 재도전 시 전투 수치는 체크포인트로 돌아갑니다. 실제 활성 시간·재도전 횟수·이미 받은 XP는 유지됩니다. 대사·로딩·정지·설정·백그라운드 시간은 제외합니다.</p><small>기록 v${r.version} · ${esc(r.gameVersion)}<br>시도 ${esc(r.attempt)}</small></section></div></div>`;
}
function open(app,id){
 if(app.modalKind==='clear-report')return;
 const r=Number(id)?R.get(app,Number(id)):app.engine?.b.honroReport?.final;if(!r)return;
 app.reportReturn=app.modalKind==='result'?{html:app.modal.innerHTML,kind:app.modalKind,scroll:app.modal.querySelector('.result-body')?.scrollTop||0}:null;
 app.open(detail(r),'clear-report');app.modal.querySelector('[data-action="close"]')?.focus({preventScroll:true});
}
function close(app){const back=app.reportReturn;app.reportReturn=null;if(back){app.modal.innerHTML=back.html;app.modalKind=back.kind;const body=app.modal.querySelector('.result-body');if(body)body.scrollTop=back.scroll;app.modal.querySelector('[data-action="clear-report"]')?.focus({preventScroll:true});}else app.close();}
function journal(app,id){return app.profile.cleared[id]?(R.get(app,id)?`<button class="journey-report" data-action="clear-report" data-id="${id}">클리어 보고서</button>`:'<small class="report-missing">이전 클리어 · 보고서 기록 없음</small>'):'';}
function rest(app){const id=app.profile.honroReportNotice?.stage;return [10,20,30].includes(id)&&R.get(app,id)&&app.profile.seen?.['act-ending-v1:'+id]?`<button class="rest-report" data-action="clear-report" data-id="${id}">방금 걸은 ${id}장 · 보고서</button>`:'';}
G.HonroClearReportUI={summary,detail,growth,open,close,journal,rest};
})(globalThis);
;await yieldIfNeeded();(function(G){'use strict';
const C=G.HONRO_CORE,E=G.HonroEquipment,H=G.HONRO_CONTENT,esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pending=p=>Object.entries(p.equipment.rewardLedger).filter(([id,r])=>r.state==='pending'&&E.publicEvent(C.EQUIPMENT_EVENTS.find(e=>e.eventId===id))).map(([id])=>id);
// Event stage is recorded; the prior owner and discovery scene are not.
// Keep older pending ledgers neutral rather than inventing a giver or a corpse.
function sourceLabel(ev){const stage=H.stages.find(s=>s.id===ev.stage)||H.stages[ev.stage-1];return Number.isInteger(ev.stage)?`${ev.stage}장${stage?.name?' · '+stage.name:''}`:'';}
const name=cls=>H.hero[cls]?.name||'',item=id=>C.EQUIPMENT_MAP[id],pct=n=>Math.round(n*100),signed=n=>(n>0?'+':'')+Number(n.toFixed(2));
function icon(id){const i=item(id);return `<img class="equipment-icon" src="${esc(G.HONRO_EQUIPMENT_ICONS?.[id]||i.iconPath)}" alt="" width="56" height="56">`;}
const optionNames={hp:'체력',mp:'기력',attack:'공격',armor:'방어',move:'이동',regen:'기력 재생',crit:'치명 확률',critMult:'치명 배율',cost:'기력 소모'};
function options(i){const base=i.basicOptions.map(o=>`<span>${esc(optionNames[o.key]||o.label)} <b>${o.key==='cost'?'−':'+'}${o.value}${esc(o.key==='regen'?'':o.unit)}</b></span>`).join(''),m=C.EQUIPMENT_SKILL_OPTIONS[i.itemId];return base+(m?`<span class="equipment-skill-option">${esc(m.skills.map(id=>C.SKILLS[id]?.name||id).join('·'))} <b>${m.damage?'피해 +'+pct(m.damage)+'%':'기력 −'+pct(m.cost)+'%'}</b></span>`:'');}
function effectBrief(i){const e=C.EQUIPMENT_EFFECT_MAP[i.effectId];return e?e.benefit+' '+e.limit:'';}
function compatible(p,cls){return p.equipment.ownedItemIds.filter(id=>!item(id).characterClass||item(id).characterClass===cls);}
function selected(app){const id=app.equipmentSelected;return id&&compatible(app.profile,app.cls).includes(id)?id:null;}
function lockedReason(app){return E.equipLockReason(app);}
function slot(app,kind){const id=app.profile.equipment.equippedByClass[app.cls][kind],i=id&&item(id);return `<button class="equipment-worn ${app.equipmentFilter===kind?'active':''}" data-action="equipment-slot" data-id="${kind}" aria-label="${kind==='personal'?'전용':'공용'}: ${i?esc(i.name):'빈 칸'}"><span class="equipment-slot-picture">${i?icon(id):'<span aria-hidden="true">＋</span>'}</span><span><small>${kind==='personal'?'전용':'공용'}</small><strong>${i?esc(i.name):'비어 있음'}</strong></span></button>`;}
function itemStyle(i){return `tier-${i.tier}${i.effectCategory==='unique'?' has-unique':''}`;}
function seal(i){return `<span class="equipment-tier" aria-hidden="true">${i.tier}</span>${i.effectCategory==='unique'?'<span class="equipment-unique-seal" aria-hidden="true">✦</span>':''}`;}
function bagTile(app,id){const i=item(id),from=E.wearer(app.profile,id),isSelected=selected(app)===id;return `<button class="equipment-bag-item ${itemStyle(i)}${from&&from!==app.cls?' borrowed':''}${isSelected?' selected':''}${from===app.cls?' worn':''}" data-action="equipment-inspect" data-id="${id}" aria-pressed="${isSelected}" aria-label="${esc(i.name)} · ${i.tier}등급${i.effectCategory==='unique'?' · 고유능력':''}${from?' · '+esc(name(from))+' 착용':''}">${icon(id)}<span><strong>${esc(i.name)}</strong><small>${from?from===app.cls?'착용 중':esc(name(from))+' 착용':i.characterClass?'전용':'공용'}</small></span>${seal(i)}${from===app.cls?'<i aria-hidden="true">✓</i>':''}</button>`;}
function statsComparison(p,cls,id){const i=item(id),h=p.heroes[cls],ids=E.ids(p,cls).filter(x=>item(x).slot!==i.slot);ids.push(id);const a=C.heroStats(h,cls),b=C.heroStats({...h,equipmentIds:ids},cls),rows=[];
 for(const [key,label]of [['hp','체력'],['mp','기력'],['attack','공격'],['armor','방어'],['move','이동'],['regen','재생'],['critChance','치명'],['critMultiplier','치명 배율']]){const d=b[key]-a[key];if(Math.abs(d)<.00001)continue;const v=['armor','critChance'].includes(key)?signed(d*100)+'%p':signed(d);rows.push(`<span class="${d>0?'up':'down'}">${label} ${v}</span>`);}
 const oldCost=C.equipmentOptions(E.ids(p,cls),cls).cost||0,newCost=C.equipmentOptions(ids,cls).cost||0,d=newCost-oldCost;if(d)rows.push(`<span class="${d>0?'up':'down'}">기력 소모 ${signed(-d)}%</span>`);
 return rows.length?`<div class="equipment-difference" aria-label="현재 장비와 차이">${rows.join('')}</div>`:'';
}
function detail(app){const id=selected(app);if(!id)return '<p class="equipment-hint">물건을 누르면 장착할 수 있습니다.</p>';const i=item(id),current=app.profile.equipment.equippedByClass[app.cls][i.slot],from=E.wearer(app.profile,id),worn=current===id,can=E.canEquip(app),transfer=from&&from!==app.cls,confirm=app.equipmentTransferId===id;
 return `<section class="equipment-detail" data-equipment-detail aria-label="${esc(i.name)} 설명"><header class="equipment-detail-head"><h4>${esc(i.name)}</h4><button class="equipment-detail-close" data-action="equipment-detail-close" aria-label="장비 설명 닫기">×</button></header><div class="equipment-detail-copy"><p class="equipment-lore">${esc(i.lore)}</p><div class="equipment-options">${options(i)}</div>${i.effectId?`<p class="equipment-effect ${i.effectCategory==='basic'?'basic-modifier':''}">${i.effectCategory==='basic'?'<small>기초 보정</small> ' : '<small>고유능력</small> '}${esc(effectBrief(i))}</p>`:''}${worn?'<p class="equipment-current-note">착용 중</p>':statsComparison(app.profile,app.cls,id)}${transfer?`<p class="equipment-current-note">${esc(name(from))} 착용 중</p>`:current&&!worn?`<p class="equipment-replaces">교체: ${esc(item(current).name)}</p>`:''}</div><div class="equipment-detail-actions">${confirm?`<span>${esc(name(from))}에게서 옮길까요?</span><div><button data-action="equipment-transfer-cancel">취소</button><button class="primary" data-action="equipment-transfer" data-id="${id}" ${can?'':'disabled'}>가져와 장착</button></div>`:`<button class="${worn?'':'primary'}" data-action="${worn?'equipment-remove':'equipment-equip'}" data-id="${worn?i.slot:id}" ${can?'':'disabled'}>${worn?'장착 해제':transfer?'가져와 장착':'장착'}</button>`}</div></section>`;
}
function rewardLink(app){const list=pending(app.profile);if(!list.length)return '';const ev=C.EQUIPMENT_EVENTS.find(e=>e.eventId===list[0]);return `<button class="equipment-unclaimed" data-action="equipment-pending" aria-label="물건 살피기${sourceLabel(ev)?' · '+esc(sourceLabel(ev)):''}"><span class="equipment-reward-preview" aria-hidden="true">${ev.itemIds.map(id=>icon(id)).join('')}</span><span class="equipment-unclaimed-copy"><strong>물건 살피기</strong></span><span aria-hidden="true">›</span></button>`;}
function panel(app){const p=app.profile,cls=app.cls,all=compatible(p,cls),filter=['personal','common'].includes(app.equipmentFilter)?app.equipmentFilter:null,list=all.filter(id=>!filter||item(id).slot===filter),lock=lockedReason(app);
 if(app.equipmentDetailClass!==cls){app.equipmentSelected=null;app.equipmentTransferId=null;app.equipmentDetailClass=cls;}if(app.equipmentSelected&&(!selected(app)||!list.includes(app.equipmentSelected)))app.equipmentSelected=null;
 const focusAt=list.indexOf(selected(app)),bag=list.map((id,n)=>bagTile(app,id)+((n%2===1||n===list.length-1)&&Math.floor(n/2)===Math.floor(focusAt/2)&&focusAt>=0?detail(app):'')).join('');
 return `<section class="equipment-panel" aria-label="${esc(name(cls))} 장비"><div class="equipment-heading"><h3>${esc(name(cls))}의 장비</h3></div><div class="equipment-slots">${slot(app,'personal')}${slot(app,'common')}</div>${lock?`<p class="equipment-lock" role="status">${esc(lock)}</p>`:''}<div class="equipment-bag-heading"><h4>보유 물건 <span>${list.length}</span></h4>${filter?'<button data-action="equipment-all">전체 보기</button>':''}</div>${rewardLink(app)}<div class="equipment-inventory" id="equipment-bag">${bag||`<p class="equipment-empty">${filter?'이 칸에 맞는 물건이 없습니다.':'아직 보유한 물건이 없습니다.'}</p>`}</div>${list.length&&!selected(app)?'<p class="equipment-hint">물건을 누르면 장착할 수 있습니다.</p>':''}</section>`;
}
function maintenancePanel(app){
 const {profile:p,cls}=app,filter=app.equipmentFilter,lock=lockedReason(app);
 const list=compatible(p,cls).filter(id=>!filter||item(id).slot===filter);
 const id=list.includes(selected(app))?selected(app):null;
 const i=id&&item(id),from=id&&E.wearer(p,id),current=i&&p.equipment.equippedByClass[cls][i.slot];
 const worn=!!id&&current===id,transfer=from&&from!==cls,confirm=transfer&&app.equipmentTransferId===id;
 const slotButton=kind=>{
  const key=p.equipment.equippedByClass[cls][kind];
  return `<button type="button" data-action="equipment-slot" data-id="${kind}" aria-pressed="${filter===kind}">
   <span class="maintenance-slot-icon">${key?icon(key):'+'}</span><span><small>${kind==='personal'?'전용':'공용'}</small>
   <strong>${key?esc(item(key).name):'빈 칸'}</strong></span></button>`;
 };
 const tile=key=>{
  const who=E.wearer(p,key);
  return `<button type="button" class="maintenance-tile" data-action="equipment-inspect" data-id="${key}"
    aria-pressed="${id===key}" data-state="${who===cls?'worn':''}">
    <span class="maintenance-tile-icon">${icon(key)}</span><strong>${esc(item(key).name)}</strong>
    <small>${who?who===cls?'착용 중':esc(name(who))+' 착용':item(key).characterClass?'전용':'공용'}</small></button>`;
 };
 return `<section class="maintenance-equipment" aria-label="${esc(name(cls))} 장비">
   <div class="maintenance-equipment-slots">${slotButton('personal')}${slotButton('common')}</div>
   ${lock?`<p role="status">${esc(lock)}</p>`:''}${rewardLink(app)}
   <div class="maintenance-equipment-grid">
    <section aria-labelledby="maintenance-inventory-title">
     <header class="maintenance-row"><h2 id="maintenance-inventory-title">보유 물건 <small>${list.length}</small></h2>
      ${filter?'<button type="button" data-action="equipment-all">전체 보기</button>':''}</header>
     <div class="maintenance-bag">${list.map(tile).join('')||`<p>${filter?'이 칸에 맞는 물건이 없습니다.':'아직 보유한 물건이 없습니다.'}</p>`}</div>
    </section>
    ${i?`<article class="maintenance-detail" data-equipment-detail aria-labelledby="maintenance-item-title">
     <header class="maintenance-detail-title">
      <span class="maintenance-tile-icon">${icon(id)}</span><div><h2 id="maintenance-item-title">${esc(i.name)}</h2>
      <p>${i.characterClass?'전용':'공용'} · ${i.tier}등급${i.effectCategory==='unique'?' · 고유 효과':''}</p></div></header>
     <div class="equipment-options">${options(i)}</div>
     ${i.effectId?`<p>${esc(effectBrief(i))}</p>`:''}
     ${worn?'<p>착용 중</p>':statsComparison(p,cls,id)}
     ${transfer?`<p>${esc(name(from))} 착용 중</p>`:current&&!worn?`<p>교체할 장비 · ${esc(item(current).name)}</p>`:''}
     <div class="equipment-detail-actions maintenance-row">${confirm?`<span>${esc(name(from))}에게서 옮길까요?</span>
      <button type="button" data-action="equipment-transfer-cancel">취소</button>
      <button type="button" class="maintenance-primary" data-action="equipment-transfer" data-id="${id}" ${lock?'disabled':''}>이동 확인</button>`:
      `<button type="button" class="${worn?'':'maintenance-primary'}" data-action="${worn?'equipment-remove':'equipment-equip'}"
       data-id="${worn?i.slot:id}" ${lock?'disabled':''}>${worn?'장착 해제':transfer?'가져와 장착':'장착'}</button>`}</div>
     ${i.lore?`<details class="maintenance-more"><summary>물건 이야기</summary><p>${esc(i.lore)}</p></details>`:''}
    </article>`:'<p class="maintenance-empty">물건을 고르면 효과와 장착 상태를 볼 수 있습니다.</p>'}
   </div></section>`;
}
function closeDetail(app,focus=false){const id=selected(app);app.equipmentSelected=null;app.equipmentTransferId=null;app.root?.querySelector('[data-equipment-detail]')?.remove();for(const tile of app.root?.querySelectorAll('.equipment-bag-item.selected')||[]){tile.classList.remove('selected');tile.setAttribute('aria-pressed','false');}if(focus&&id)app.root.querySelector(`.equipment-bag-item[data-id="${id}"]`)?.focus?.({preventScroll:true});}
function key(app,e){const tab=e.target?.closest?.('[data-action=equipment-tab]');if(tab&&['ArrowLeft','ArrowRight','Home','End'].includes(e.code)){e.preventDefault();closeDetail(app);app.campTab=['ArrowLeft','Home'].includes(e.code)?'equipment':'skills';app.showCamp();app.root.querySelector('#camp-tab-'+app.campTab)?.focus?.({preventScroll:true});return true;}if(e.code!=='Escape'||app.screen!=='camp'||app.dialogue||app.modal?.classList.contains('open')||!selected(app))return false;e.preventDefault();closeDetail(app,true);return true;}
function outside(app,e){if(G.HonroMaintenance?.active(app))return;if(app.screen!=='camp'||!selected(app)||app.dialogue||app.modal?.classList.contains('open')||e.target.closest?.('.equipment-detail,.equipment-bag-item,.equipment-worn'))return;closeDetail(app);}
function prepareCamp(app,cls){const nav=app.root?.querySelector('[data-camp-view-tabs]'),prior=nav?.dataset.campClass,tab=nav?.dataset.campTab;if(prior&&tab){(app.campPositions||={})[prior+':'+tab]=app.root.querySelector('#armory')?.scrollTop||0;(app.campFilters||={})[prior]=app.equipmentFilter;(app.campBranches||={})[prior]=app.branch;if(prior!==cls){app.equipmentFilter=app.campFilters[cls]||null;app.branch=app.campBranches[cls]||0;}}return app.campPositions?.[cls+':'+(app.campTab||'equipment')]||0;}
function campLayout(app,html){const marker='<section class="stat-invest-panel">',at=html.indexOf(marker),end=html.lastIndexOf('</div></div></main>');if(at<0||end<at)return html;const tab=app.campTab==='skills'?'skills':'equipment';app.campTab=tab;let prefix=html.slice(0,at),skills=html.slice(at,end);const notice=prefix.match(/<p class="camp-resume-note"[\s\S]*?<\/p>/);if(notice){prefix=prefix.replace(notice[0],'');skills=notice[0]+skills;}const tabs=`<nav class="camp-view-tabs" data-camp-view-tabs data-camp-class="${app.cls}" data-camp-tab="${tab}" role="tablist" aria-label="동행 준비">${[['equipment','장비'],['skills','기예']].map(([id,label])=>`<button id="camp-tab-${id}" role="tab" data-action="equipment-tab" data-id="${id}" aria-controls="camp-panel-${id}" aria-selected="${tab===id}" tabindex="${tab===id?0:-1}">${label}</button>`).join('')}</nav>`;return prefix+tabs+`<section id="camp-panel-${tab}" role="tabpanel" aria-labelledby="camp-tab-${tab}">${tab==='equipment'?panel(app):(app.debugMode?app.debugLevelMarkup(app.cls):'')+skills}</section>`+html.slice(end);}
function render(app){if(G.HonroMaintenance?.active(app)){app.showCamp();return;}const host=app.root?.querySelector('.equipment-panel');if(!host)return;const id=selected(app),scroll=app.root.querySelector('#armory'),y=scroll?.scrollTop;host.outerHTML=panel(app);if(scroll)scroll.scrollTop=y;if(id)app.root.querySelector(`.equipment-bag-item[data-id="${id}"]`)?.focus?.({preventScroll:true});}
function open(app,filter=null){if(app.screen==='battle')return;if(G.HonroMaintenance&&!G.HonroMaintenance.active(app))app.maintenanceEntryTab='equipment';app.campTab='equipment';app.equipmentFilter=['personal','common'].includes(filter)?filter:null;app.equipmentTransferId=null;app.showCamp();app.root.querySelector('.equipment-panel')?.scrollIntoView?.({block:'nearest'});}
function refresh(app,text){app.equipmentTransferId=null;app.showCamp();if(G.HonroMaintenance?.active(app)){app.root.querySelector('.equipment-detail-actions button:not(:disabled)')?.focus({preventScroll:true});if(text)app.notify(text);return;}const id=selected(app);if(id)app.root.querySelector(`.equipment-bag-item[data-id="${id}"]`)?.focus?.({preventScroll:true});if(text)app.notify(text);}
function rewardCard(id,selected){const i=item(id);return `<button class="equipment-reward-item ${itemStyle(i)}${selected?' selected':''}" data-action="equipment-inspect" data-id="${id}" aria-pressed="${selected}">${icon(id)}${seal(i)}<span><small>${i.characterClass?esc(name(i.characterClass))+' 전용':'공용'}</small><strong>${esc(i.name)}</strong><span class="equipment-options">${options(i)}</span>${i.effectId?`<span class="equipment-effect ${i.effectCategory==='basic'?'basic-modifier':''}"><small>${i.effectCategory==='basic'?'기초 보정':'고유능력'}</small> ${esc(effectBrief(i))}</span>`:''}</span><i aria-hidden="true">${selected?'✓':''}</i></button>`;}
function choice(app,eventId){if(app.profile.equipment.rewardLedger[eventId]?.state!=='pending')return;app.equipmentChoice=eventId;app.equipmentSelected=null;renderChoice(app);}
function rewardFooter(app,ev){const id=ev.itemIds.includes(app.equipmentSelected)?app.equipmentSelected:null,cls=id&&(item(id).characterClass||app.cls);return `${id?statsComparison(app.profile,cls,id):''}<p>하나만 챙길 수 있습니다. 챙긴 뒤에는 바꿀 수 없습니다.</p><div><button data-action="close">나중에</button><button class="primary equipment-confirm" data-action="equipment-choice-confirm" ${id?'':'disabled'}>${id?'챙긴다':'가져갈 물건을 고르세요'}</button></div>`;}
function paintChoice(app){const ev=C.EQUIPMENT_EVENTS.find(e=>e.eventId===app.equipmentChoice);if(!ev)return;for(const button of app.modal.querySelectorAll('.equipment-reward-item')){const yes=button.dataset.id===app.equipmentSelected;button.classList.toggle('selected',yes);button.setAttribute('aria-pressed',String(yes));button.querySelector('i').textContent=yes?'✓':'';}const foot=app.modal.querySelector('.equipment-reward-footer');if(foot)foot.innerHTML=rewardFooter(app,ev);}
function renderChoice(app){const ev=C.EQUIPMENT_EVENTS.find(e=>e.eventId===app.equipmentChoice);if(!ev)return;const list=pending(app.profile),at=list.indexOf(ev.eventId);
 app.open(`<header class="equipment-reward-head"><div><h2>가져갈 물건</h2></div>${list.length>1?`<nav aria-label="살펴볼 물건 묶음"><button data-action="equipment-choice" data-id="${list[(at-1+list.length)%list.length]}" aria-label="이전 물건 묶음">‹</button><span>${at+1} / ${list.length}</span><button data-action="equipment-choice" data-id="${list[(at+1)%list.length]}" aria-label="다음 물건 묶음">›</button></nav>`:''}</header><div class="equipment-reward-options">${ev.itemIds.map(i=>rewardCard(i,i===app.equipmentSelected)).join('')}</div><footer class="equipment-reward-footer">${rewardFooter(app,ev)}</footer>`, 'equipment-dialog equipment-choice-dialog');
}
function listChoices(app){const list=pending(app.profile);if(list.length)choice(app,list[0]);else if(app.screen!=='battle')open(app);}
function safe(app,insideReward=false){const b=app.engine?.b;if(app.pendingJourneyLaunch||app.trainingRequest||G.HonroCampaignEntry?.isPending(app)||G.HonroStory?.turnPaused?.(app)||app.dialogue||app.charging||app.modal?.classList.contains('open')&&!(insideReward&&app.modalKind==='equipment-dialog equipment-choice-dialog')||G.document?.hidden)return false;if(!b)return ['camp','rest'].includes(app.screen);return !app.done&&b.side===0&&b.phase==='aim'&&!b.projectiles.length&&!b.volley&&!b.summonTurn&&!app.engine.settleBusy()&&!G.HonroAct3Void?.blocked(b)&&!G.HonroBellAnomaly?.blocked(app)&&!b.units.some(u=>u.meleeAction||u.meleeFollow==='ready');}
// Measure only while a notice is visible, on display, resize, or the existing
// throttled equipment check. Empty/hidden HUD elements do not reserve space.
function positionToast(app,host){
 if(!host||host.hidden)return;
 if(app.screen!=='battle'){host.style?.removeProperty?.('--equipment-toast-top');return;}
 const root=app.root,parts=[root?.querySelector?.('.battle-head'),root?.querySelector?.('.allied-roster')];
 let bottom=0;for(const node of parts){if(!node||node.hidden||!node.getClientRects?.().length)continue;const r=node.getBoundingClientRect();if(r.width>0&&r.height>0)bottom=Math.max(bottom,r.bottom);}
 if(bottom>0)host.style?.setProperty?.('--equipment-toast-top',`${Math.ceil(bottom+8)}px`);else host.style?.removeProperty?.('--equipment-toast-top');
}
function toast(app,rows){if(!rows.length)return;let host=document.getElementById('equipment-acquired');if(!host){host=document.createElement('aside');host.id='equipment-acquired';host.setAttribute('role','status');document.body.append(host);}host.innerHTML=rows.slice(0,3).map(r=>`<span>${icon(r.itemId)}<span><small>챙겼다</small><strong>${esc(item(r.itemId).name)}</strong></span></span>`).join('')+(rows.length>3?`<span class="equipment-acquired-more"><strong>외 ${rows.length-3}개</strong></span>`:'');host.hidden=false;positionToast(app,host);app.equipmentToastScreen=app.screen;app.equipmentToastResize??=()=>positionToast(app,host);G.addEventListener?.('resize',app.equipmentToastResize);clearTimeout(app.equipmentToastTimer);app.equipmentToastTimer=setTimeout(()=>{host.hidden=true;host.style?.removeProperty?.('--equipment-toast-top');G.removeEventListener?.('resize',app.equipmentToastResize);},4800);}
function tick(app){const now=performance.now(),ready=safe(app),notice=document.getElementById('equipment-acquired'),existing=document.getElementById('equipment-pending-battle');if(notice&&!notice.hidden&&app.equipmentToastScreen!==app.screen){positionToast(app,notice);app.equipmentToastScreen=app.screen;}if(notice&&!notice.hidden&&now>=(app.equipmentToastLayoutCheck||0)){positionToast(app,notice);app.equipmentToastLayoutCheck=now+700;}if(existing)existing.hidden=app.screen!=='battle'||!ready||!pending(app.profile).length;if(now<(app.equipmentNextCheck||0)||!ready||app.customMap||app.training)return;app.equipmentNextCheck=now+700;E.observe(app);if(now>=(app.equipmentNextToast||0)){const rows=E.notices(app);toast(app,rows);if(rows.length)app.equipmentNextToast=now+5000;}const list=pending(app.profile);let button=document.getElementById('equipment-pending-battle');if(app.screen==='battle'&&list.length){if(!button){button=document.createElement('button');button.id='equipment-pending-battle';button.dataset.action='equipment-pending';button.setAttribute('aria-haspopup','dialog');document.body.append(button);}button.textContent='물건 살피기';button.hidden=false;}else if(button)button.hidden=true;}
function saveError(app,reward=false){if(!app.equipmentSaveFailed)return;const notice=document.getElementById('notice');if(notice)notice.hidden=true;const host=reward?app.modal.querySelector('.equipment-reward-footer'):app.root.querySelector('.equipment-detail-actions');if(host&&!host.querySelector('[data-equipment-error]'))host.insertAdjacentHTML('afterbegin','<p class="equipment-save-error" data-equipment-error role="alert">'+esc(app.profileStore.saveFailureMessage?.()||'저장하지 못했습니다. 다시 시도해 주세요.')+'</p>');}
function handle(app,el){const a=el.dataset.action,id=el.dataset.id;if(!a?.startsWith('equipment-'))return false;if(app.screen==='battle'&&['equipment-pending','equipment-choice'].includes(a)&&!safe(app,a==='equipment-choice')){app.notify('기예가 멎은 뒤 물건을 살필 수 있습니다.');return true;}
 if(a==='equipment-tab'){if(['equipment','skills'].includes(id)){closeDetail(app);app.campTab=id;app.showCamp();app.root.querySelector('#camp-tab-'+id)?.focus?.({preventScroll:true});}return true;}
 if(a==='equipment-detail-close'){closeDetail(app,true);return true;}
 if(a==='equipment-open')open(app);if(a==='equipment-all'){app.equipmentFilter=null;render(app);}if(a==='equipment-slot'){app.equipmentFilter=app.equipmentFilter===id?null:id;app.equipmentSelected=app.profile.equipment.equippedByClass[app.cls][id]||null;app.equipmentTransferId=null;render(app);}
 if(a==='equipment-inspect'){if(!item(id))return true;app.equipmentSelected=id;app.equipmentTransferId=null;if(app.modalKind==='equipment-dialog equipment-choice-dialog')paintChoice(app);else{app.equipmentDetailClass=app.cls;render(app);app.root.querySelector('[data-equipment-detail]')?.scrollIntoView?.({block:'nearest'});}}
 if(a==='equipment-pending')listChoices(app);if(a==='equipment-choice')choice(app,id);
 if(a==='equipment-choice-confirm'){const ev=app.equipmentChoice,chosen=app.equipmentSelected;if(chosen&&E.choose(app,ev,chosen)){app.equipmentSelected=null;app.equipmentChoice=null;app.close();if(app.screen==='camp')app.showCamp();else if(app.screen==='rest'){const link=app.root.querySelector('.rest-equipment');if(link)link.textContent=pending(app.profile).length?'물건 살피기':'장비';}toast(app,E.notices(app));}else saveError(app,true);}
 if(a==='equipment-equip'){if(!E.canEquip(app)||!selected(app)||selected(app)!==id)return true;const from=E.wearer(app.profile,id);if(from&&from!==app.cls){app.equipmentTransferId=id;render(app);}else if(E.equip(app,app.cls,id))refresh(app,`${name(app.cls)} · ${item(id).name} 장착`);else saveError(app);}
 if(a==='equipment-transfer-cancel'){app.equipmentTransferId=null;render(app);}if(a==='equipment-transfer'&&app.equipmentTransferId===id){if(E.equip(app,app.cls,id,true))refresh(app,`${name(app.cls)} · ${item(id).name} 장착`);else saveError(app);}
 if(a==='equipment-remove'){if(E.equip(app,app.cls,null,false,id))refresh(app,'장착을 해제했습니다.');else saveError(app);}return true;
}
G.HonroEquipmentUI={icon,card:rewardCard,panel,maintenancePanel,open,choice,listChoices,handle,tick,safe,statsComparison,effectBrief,closeDetail,key,outside,prepareCamp,campLayout};
})(globalThis);
;await yieldIfNeeded();
