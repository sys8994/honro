(function (G) {
  'use strict';
  // Menu-only, retained vector paintings. These do not add world geometry,
  // request assets, inspect progression, or own any character interactions.
  // The broad pine crown language follows the approved environment SVGs;
  // existing artwork and the shared combat renderer are intentionally untouched.
  const variants = Object.freeze(['forest', 'river', 'cliff', 'temple', 'cave', 'dawn']);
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
  function campGround(p, id, preparing) {
    return group('continuous-travelling-ground',
      path('M-40 731C143 685 266 684 418 698S644 682 778 689 1016 692 1146 710 1421 678 1640 693V930H-40Z', `url(#${id}-ground)`) +
      path('M-40 753C135 707 255 711 414 731S653 710 797 714 1020 746 1168 740 1433 695 1640 710L1640 753C1421 730 1330 761 1187 779S1009 786 884 780 723 771 622 781 436 779 285 753 104 749-40 802Z', '#767865', 'opacity=".17"') +
      path('M-30 770C116 728 239 732 389 749S650 731 792 741 1015 775 1155 767 1434 720 1631 729', 'none', 'stroke="#b0a787" stroke-width="2" opacity=".15"') +
      (preparing?'':group('fire-ground-light', glow(800, 758, 300, 103, `${id}-fire-ground`), 'data-rest-motion="fire-ground"')) +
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
  function sharedRest(stage,variant,preparing){
    const K=G.HonroEnvironmentVectorKit,style=K.REST_STYLES[stage];
    const underground=!!style.underground,id=`honro-rest-shared-${stage}`;
    const guardian=stage===10?G.HONRO_REST_BACKDROPS?.landmarks?.guardianRootSteps:null;
    const key=`shared-rest:${stage}:${G.HONRO_REST_BACKDROPS?.revision||0}:${!!guardian}:${preparing}`;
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
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" data-journey-art="shared-${style.name}" data-rest-stage="${stage}" data-journey-layer="${underground?'underground':'surface'}">`+defs+far+water+buildings+(stage===5?retainedRestFall(id):'')+floor+body(assembly.near,'near')+landmark+flag+weather(variant,underground)+grass+(preparing?'':light+campProps(id))+'</svg>';
    const coloured=restColour(svg,stage);cache.set(key,coloured);return coloured;
  }
  function scene(variant, layer = 'surface', stage = 0, preparing = false) {
    variant = variants.includes(variant) ? variant : 'forest';
    layer = variant === 'cave' || layer === 'underground' ? 'underground' : 'surface';
    const underground = layer === 'underground';
    if(G.HonroEnvironmentVectorKit?.REST_STYLES[stage])return sharedRest(stage,variant,preparing);
    const backdrop=underground?null:campaignBackdropSource(stage);
    const key = `scene:${variant}:${layer}:${stage}:${!!backdrop?.source}:${preparing}`;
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
      (underground ? cavernBackdrop(p, id) : campaignBackdrop(stage,id,backdrop)||farLandscape(p, id, variant)) + placeLandscape(variant, p, id, underground) + (stage===8&&!underground?warehouseApproach(p):'') + weather(variant, underground) + campGround(p, id, preparing) + (preparing?'':campProps(id)) + '</svg>';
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

  G.HonroJourneyArt = Object.freeze({
    scene, variants, motionFrame,
    anchors: Object.freeze({
      fire: Object.freeze({ x: 800, y: 745, groundY: 765 }),
      signpost: Object.freeze({ x: 1370, y: 628, groundY: 769 }),
      gathering: Object.freeze({ x: 800, y: 760, left: 480, right: 1130 }),
      scene: Object.freeze({ width: 1600, height: 900 })
    })
  });
})(globalThis);
