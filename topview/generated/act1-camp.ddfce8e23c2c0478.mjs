import{yieldIfNeeded}from"../../web/runtime/load-data.36ebfa6c4287ef7a.js";(function(G){'use strict';const D={"pause":{"prefix":"fas","iconName":"pause","icon":[320,512,[9208],"f04c","M48 64C21.5 64 0 85.5 0 112L0 400c0 26.5 21.5 48 48 48l32 0c26.5 0 48-21.5 48-48l0-288c0-26.5-21.5-48-48-48L48 64zm192 0c-26.5 0-48 21.5-48 48l0 288c0 26.5 21.5 48 48 48l32 0c26.5 0 48-21.5 48-48l0-288c0-26.5-21.5-48-48-48l-32 0z"]},"gear":{"prefix":"fas","iconName":"gear","icon":[512,512,[9881,"cog"],"f013","M495.9 166.6c3.2 8.7 .5 18.4-6.4 24.6l-43.3 39.4c1.1 8.3 1.7 16.8 1.7 25.4s-.6 17.1-1.7 25.4l43.3 39.4c6.9 6.2 9.6 15.9 6.4 24.6c-4.4 11.9-9.7 23.3-15.8 34.3l-4.7 8.1c-6.6 11-14 21.4-22.1 31.2c-5.9 7.2-15.7 9.6-24.5 6.8l-55.7-17.7c-13.4 10.3-28.2 18.9-44 25.4l-12.5 57.1c-2 9.1-9 16.3-18.2 17.8c-13.8 2.3-28 3.5-42.5 3.5s-28.7-1.2-42.5-3.5c-9.2-1.5-16.2-8.7-18.2-17.8l-12.5-57.1c-15.8-6.5-30.6-15.1-44-25.4L83.1 425.9c-8.8 2.8-18.6 .3-24.5-6.8c-8.1-9.8-15.5-20.2-22.1-31.2l-4.7-8.1c-6.1-11-11.4-22.4-15.8-34.3c-3.2-8.7-.5-18.4 6.4-24.6l43.3-39.4C64.6 273.1 64 264.6 64 256s.6-17.1 1.7-25.4L22.4 191.2c-6.9-6.2-9.6-15.9-6.4-24.6c4.4-11.9 9.7-23.3 15.8-34.3l4.7-8.1c6.6-11 14-21.4 22.1-31.2c5.9-7.2 15.7-9.6 24.5-6.8l55.7 17.7c13.4-10.3 28.2-18.9 44-25.4l12.5-57.1c2-9.1 9-16.3 18.2-17.8C227.3 1.2 241.5 0 256 0s28.7 1.2 42.5 3.5c9.2 1.5 16.2 8.7 18.2 17.8l12.5 57.1c15.8 6.5 30.6 15.1 44 25.4l55.7-17.7c8.8-2.8 18.6-.3 24.5 6.8c8.1 9.8 15.5 20.2 22.1 31.2l4.7 8.1c6.1 11 11.4 22.4 15.8 34.3zM256 336a80 80 0 1 0 0-160 80 80 0 1 0 0 160z"]},"expand":{"prefix":"fas","iconName":"expand","icon":[448,512,[],"f065","M32 32C14.3 32 0 46.3 0 64l0 96c0 17.7 14.3 32 32 32s32-14.3 32-32l0-64 64 0c17.7 0 32-14.3 32-32s-14.3-32-32-32L32 32zM64 352c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 96c0 17.7 14.3 32 32 32l96 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-64 0 0-64zM320 32c-17.7 0-32 14.3-32 32s14.3 32 32 32l64 0 0 64c0 17.7 14.3 32 32 32s32-14.3 32-32l0-96c0-17.7-14.3-32-32-32l-96 0zM448 352c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 64-64 0c-17.7 0-32 14.3-32 32s14.3 32 32 32l96 0c17.7 0 32-14.3 32-32l0-96z"]},"volumeHigh":{"prefix":"fas","iconName":"volume-high","icon":[640,512,[128266,"volume-up"],"f028","M533.6 32.5C598.5 85.2 640 165.8 640 256s-41.5 170.7-106.4 223.5c-10.3 8.4-25.4 6.8-33.8-3.5s-6.8-25.4 3.5-33.8C557.5 398.2 592 331.2 592 256s-34.5-142.2-88.7-186.3c-10.3-8.4-11.8-23.5-3.5-33.8s23.5-11.8 33.8-3.5zM473.1 107c43.2 35.2 70.9 88.9 70.9 149s-27.7 113.8-70.9 149c-10.3 8.4-25.4 6.8-33.8-3.5s-6.8-25.4 3.5-33.8C475.3 341.3 496 301.1 496 256s-20.7-85.3-53.2-111.8c-10.3-8.4-11.8-23.5-3.5-33.8s23.5-11.8 33.8-3.5zm-60.5 74.5C434.1 199.1 448 225.9 448 256s-13.9 56.9-35.4 74.5c-10.3 8.4-25.4 6.8-33.8-3.5s-6.8-25.4 3.5-33.8C393.1 284.4 400 271 400 256s-6.9-28.4-17.7-37.3c-10.3-8.4-11.8-23.5-3.5-33.8s23.5-11.8 33.8-3.5zM301.1 34.8C312.6 40 320 51.4 320 64l0 384c0 12.6-7.4 24-18.9 29.2s-25 3.1-34.4-5.3L131.8 352 64 352c-35.3 0-64-28.7-64-64l0-64c0-35.3 28.7-64 64-64l67.8 0L266.7 40.1c9.4-8.4 22.9-10.4 34.4-5.3z"]},"shieldHalved":{"prefix":"fas","iconName":"shield-halved","icon":[512,512,["shield-alt"],"f3ed","M256 0c4.6 0 9.2 1 13.4 2.9L457.7 82.8c22 9.3 38.4 31 38.3 57.2c-.5 99.2-41.3 280.7-213.6 363.2c-16.7 8-36.1 8-52.8 0C57.3 420.7 16.5 239.2 16 140c-.1-26.2 16.3-47.9 38.3-57.2L242.7 2.9C246.8 1 251.4 0 256 0zm0 66.8l0 378.1C394 378 431.1 230.1 432 141.4L256 66.8s0 0 0 0z"]},"personRunning":{"prefix":"fas","iconName":"person-running","icon":[448,512,[127939,"running"],"f70c","M320 48a48 48 0 1 0 -96 0 48 48 0 1 0 96 0zM125.7 175.5c9.9-9.9 23.4-15.5 37.5-15.5c1.9 0 3.8 .1 5.6 .3L137.6 254c-9.3 28 1.7 58.8 26.8 74.5l86.2 53.9-25.4 88.8c-4.9 17 5 34.7 22 39.6s34.7-5 39.6-22l28.7-100.4c5.9-20.6-2.6-42.6-20.7-53.9L238 299l30.9-82.4 5.1 12.3C289 264.7 323.9 288 362.7 288l21.3 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-21.3 0c-12.9 0-24.6-7.8-29.5-19.7l-6.3-15c-14.6-35.1-44.1-61.9-80.5-73.1l-48.7-15c-11.1-3.4-22.7-5.2-34.4-5.2c-31 0-60.8 12.3-82.7 34.3L57.4 153.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0l23.1-23.1zM91.2 352L32 352c-17.7 0-32 14.3-32 32s14.3 32 32 32l69.6 0c19 0 36.2-11.2 43.9-28.5L157 361.6l-9.5-6c-17.5-10.9-30.5-26.8-37.9-44.9L91.2 352z"]},"crosshairs":{"prefix":"fas","iconName":"crosshairs","icon":[512,512,[],"f05b","M256 0c17.7 0 32 14.3 32 32l0 10.4c93.7 13.9 167.7 88 181.6 181.6l10.4 0c17.7 0 32 14.3 32 32s-14.3 32-32 32l-10.4 0c-13.9 93.7-88 167.7-181.6 181.6l0 10.4c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-10.4C130.3 455.7 56.3 381.7 42.4 288L32 288c-17.7 0-32-14.3-32-32s14.3-32 32-32l10.4 0C56.3 130.3 130.3 56.3 224 42.4L224 32c0-17.7 14.3-32 32-32zM107.4 288c12.5 58.3 58.4 104.1 116.6 116.6l0-20.6c0-17.7 14.3-32 32-32s32 14.3 32 32l0 20.6c58.3-12.5 104.1-58.4 116.6-116.6L384 288c-17.7 0-32-14.3-32-32s14.3-32 32-32l20.6 0C392.1 165.7 346.3 119.9 288 107.4l0 20.6c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-20.6C165.7 119.9 119.9 165.7 107.4 224l20.6 0c17.7 0 32 14.3 32 32s-14.3 32-32 32l-20.6 0zM256 224a32 32 0 1 1 0 64 32 32 0 1 1 0-64z"]},"map":{"prefix":"fas","iconName":"map","icon":[576,512,[128506,62072],"f279","M384 476.1L192 421.2l0-385.3L384 90.8l0 385.3zm32-1.2l0-386.5L543.1 37.5c15.8-6.3 32.9 5.3 32.9 22.3l0 334.8c0 9.8-6 18.6-15.1 22.3L416 474.8zM15.1 95.1L160 37.2l0 386.5L32.9 474.5C17.1 480.8 0 469.2 0 452.2L0 117.4c0-9.8 6-18.6 15.1-22.3z"]},"bookOpen":{"prefix":"fas","iconName":"book-open","icon":[576,512,[128214,128366],"f518","M249.6 471.5c10.8 3.8 22.4-4.1 22.4-15.5l0-377.4c0-4.2-1.6-8.4-5-11C247.4 52 202.4 32 144 32C93.5 32 46.3 45.3 18.1 56.1C6.8 60.5 0 71.7 0 83.8L0 454.1c0 11.9 12.8 20.2 24.1 16.5C55.6 460.1 105.5 448 144 448c33.9 0 79 14 105.6 23.5zm76.8 0C353 462 398.1 448 432 448c38.5 0 88.4 12.1 119.9 22.6c11.3 3.8 24.1-4.6 24.1-16.5l0-370.3c0-12.1-6.8-23.3-18.1-27.6C529.7 45.3 482.5 32 432 32c-58.4 0-103.4 20-123 35.6c-3.3 2.6-5 6.8-5 11L304 456c0 11.4 11.7 19.3 22.4 15.5z"]},"rotateRight":{"prefix":"fas","iconName":"rotate-right","icon":[512,512,["redo-alt","rotate-forward"],"f2f9","M463.5 224l8.5 0c13.3 0 24-10.7 24-24l0-128c0-9.7-5.8-18.5-14.8-22.2s-19.3-1.7-26.2 5.2L413.4 96.6c-87.6-86.5-228.7-86.2-315.8 1c-87.5 87.5-87.5 229.3 0 316.8s229.3 87.5 316.8 0c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0c-62.5 62.5-163.8 62.5-226.3 0s-62.5-163.8 0-226.3c62.2-62.2 162.7-62.5 225.3-1L327 183c-6.9 6.9-8.9 17.2-5.2 26.2s12.5 14.8 22.2 14.8l119.5 0z"]},"arrowUp":{"prefix":"fas","iconName":"arrow-up","icon":[384,512,[8593],"f062","M214.6 41.4c-12.5-12.5-32.8-12.5-45.3 0l-160 160c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L160 141.2 160 448c0 17.7 14.3 32 32 32s32-14.3 32-32l0-306.7L329.4 246.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3l-160-160z"]},"heart":{"prefix":"fas","iconName":"heart","icon":[512,512,[128153,128154,128155,128156,128420,129293,129294,129505,9829,10084,61578],"f004","M47.6 300.4L228.3 469.1c7.5 7 17.4 10.9 27.7 10.9s20.2-3.9 27.7-10.9L464.4 300.4c30.4-28.3 47.6-68 47.6-109.5v-5.8c0-69.9-50.5-129.5-119.4-141C347 36.5 300.6 51.4 268 84L256 96 244 84c-32.6-32.6-79-47.5-124.6-39.9C50.5 55.6 0 115.2 0 185.1v5.8c0 41.5 17.2 81.2 47.6 109.5z"]},"droplet":{"prefix":"fas","iconName":"droplet","icon":[384,512,[128167,"tint"],"f043","M192 512C86 512 0 426 0 320C0 228.8 130.2 57.7 166.6 11.7C172.6 4.2 181.5 0 191.1 0l1.8 0c9.6 0 18.5 4.2 24.5 11.7C253.8 57.7 384 228.8 384 320c0 106-86 192-192 192zM96 336c0-8.8-7.2-16-16-16s-16 7.2-16 16c0 61.9 50.1 112 112 112c8.8 0 16-7.2 16-16s-7.2-16-16-16c-44.2 0-80-35.8-80-80z"]},"hourglassHalf":{"prefix":"fas","iconName":"hourglass-half","icon":[384,512,["hourglass-2"],"f252","M32 0C14.3 0 0 14.3 0 32S14.3 64 32 64l0 11c0 42.4 16.9 83.1 46.9 113.1L146.7 256 78.9 323.9C48.9 353.9 32 394.6 32 437l0 11c-17.7 0-32 14.3-32 32s14.3 32 32 32l32 0 256 0 32 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l0-11c0-42.4-16.9-83.1-46.9-113.1L237.3 256l67.9-67.9c30-30 46.9-70.7 46.9-113.1l0-11c17.7 0 32-14.3 32-32s-14.3-32-32-32L320 0 64 0 32 0zM96 75l0-11 192 0 0 11c0 19-5.6 37.4-16 53L112 128c-10.3-15.6-16-34-16-53zm16 309c3.5-5.3 7.6-10.3 12.1-14.9L192 301.3l67.9 67.9c4.6 4.6 8.6 9.6 12.1 14.9L112 384z"]},"bolt":{"prefix":"fas","iconName":"bolt","icon":[448,512,[9889,"zap"],"f0e7","M349.4 44.6c5.9-13.7 1.5-29.7-10.6-38.5s-28.6-8-39.9 1.8l-256 224c-10 8.8-13.6 22.9-8.9 35.3S50.7 288 64 288l111.5 0L98.6 467.4c-5.9 13.7-1.5 29.7 10.6 38.5s28.6 8 39.9-1.8l256-224c10-8.8 13.6-22.9 8.9-35.3s-16.6-20.7-30-20.7l-111.5 0L349.4 44.6z"]},"fireFlameCurved":{"prefix":"fas","iconName":"fire-flame-curved","icon":[384,512,["fire-alt"],"f7e4","M153.6 29.9l16-21.3C173.6 3.2 180 0 186.7 0C198.4 0 208 9.6 208 21.3V43.5c0 13.1 5.4 25.7 14.9 34.7L307.6 159C356.4 205.6 384 270.2 384 337.7C384 434 306 512 209.7 512H192C86 512 0 426 0 320v-3.8c0-48.8 19.4-95.6 53.9-130.1l3.5-3.5c4.2-4.2 10-6.6 16-6.6C85.9 176 96 186.1 96 198.6V288c0 35.3 28.7 64 64 64s64-28.7 64-64v-3.9c0-18-7.2-35.3-19.9-48l-38.6-38.6c-24-24-37.5-56.7-37.5-90.7c0-27.7 9-54.8 25.6-76.9z"]},"snowflake":{"prefix":"fas","iconName":"snowflake","icon":[448,512,[10052,10054],"f2dc","M224 0c17.7 0 32 14.3 32 32l0 30.1 15-15c9.4-9.4 24.6-9.4 33.9 0s9.4 24.6 0 33.9l-49 49 0 70.3 61.4-35.8 17.7-66.1c3.4-12.8 16.6-20.4 29.4-17s20.4 16.6 17 29.4l-5.2 19.3 23.6-13.8c15.3-8.9 34.9-3.7 43.8 11.5s3.8 34.9-11.5 43.8l-25.3 14.8 21.7 5.8c12.8 3.4 20.4 16.6 17 29.4s-16.6 20.4-29.4 17l-67.7-18.1L287.5 256l60.9 35.5 67.7-18.1c12.8-3.4 26 4.2 29.4 17s-4.2 26-17 29.4l-21.7 5.8 25.3 14.8c15.3 8.9 20.4 28.5 11.5 43.8s-28.5 20.4-43.8 11.5l-23.6-13.8 5.2 19.3c3.4 12.8-4.2 26-17 29.4s-26-4.2-29.4-17l-17.7-66.1L256 311.7l0 70.3 49 49c9.4 9.4 9.4 24.6 0 33.9s-24.6 9.4-33.9 0l-15-15 0 30.1c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-30.1-15 15c-9.4 9.4-24.6 9.4-33.9 0s-9.4-24.6 0-33.9l49-49 0-70.3-61.4 35.8-17.7 66.1c-3.4 12.8-16.6 20.4-29.4 17s-20.4-16.6-17-29.4l5.2-19.3L48.1 395.6c-15.3 8.9-34.9 3.7-43.8-11.5s-3.7-34.9 11.5-43.8l25.3-14.8-21.7-5.8c-12.8-3.4-20.4-16.6-17-29.4s16.6-20.4 29.4-17l67.7 18.1L160.5 256 99.6 220.5 31.9 238.6c-12.8 3.4-26-4.2-29.4-17s4.2-26 17-29.4l21.7-5.8L15.9 171.6C.6 162.7-4.5 143.1 4.4 127.9s28.5-20.4 43.8-11.5l23.6 13.8-5.2-19.3c-3.4-12.8 4.2-26 17-29.4s26 4.2 29.4 17l17.7 66.1L192 200.3l0-70.3L143 81c-9.4-9.4-9.4-24.6 0-33.9s24.6-9.4 33.9 0l15 15L192 32c0-17.7 14.3-32 32-32z"]},"shield":{"prefix":"fas","iconName":"shield","icon":[512,512,[128737,"shield-blank"],"f132","M256 0c4.6 0 9.2 1 13.4 2.9L457.7 82.8c22 9.3 38.4 31 38.3 57.2c-.5 99.2-41.3 280.7-213.6 363.2c-16.7 8-36.1 8-52.8 0C57.3 420.7 16.5 239.2 16 140c-.1-26.2 16.3-47.9 38.3-57.2L242.7 2.9C246.8 1 251.4 0 256 0z"]},"wandMagicSparkles":{"prefix":"fas","iconName":"wand-magic-sparkles","icon":[576,512,["magic-wand-sparkles"],"e2ca","M234.7 42.7L197 56.8c-3 1.1-5 4-5 7.2s2 6.1 5 7.2l37.7 14.1L248.8 123c1.1 3 4 5 7.2 5s6.1-2 7.2-5l14.1-37.7L315 71.2c3-1.1 5-4 5-7.2s-2-6.1-5-7.2L277.3 42.7 263.2 5c-1.1-3-4-5-7.2-5s-6.1 2-7.2 5L234.7 42.7zM46.1 395.4c-18.7 18.7-18.7 49.1 0 67.9l34.6 34.6c18.7 18.7 49.1 18.7 67.9 0L529.9 116.5c18.7-18.7 18.7-49.1 0-67.9L495.3 14.1c-18.7-18.7-49.1-18.7-67.9 0L46.1 395.4zM484.6 82.6l-105 105-23.3-23.3 105-105 23.3 23.3zM7.5 117.2C3 118.9 0 123.2 0 128s3 9.1 7.5 10.8L64 160l21.2 56.5c1.7 4.5 6 7.5 10.8 7.5s9.1-3 10.8-7.5L128 160l56.5-21.2c4.5-1.7 7.5-6 7.5-10.8s-3-9.1-7.5-10.8L128 96 106.8 39.5C105.1 35 100.8 32 96 32s-9.1 3-10.8 7.5L64 96 7.5 117.2zm352 256c-4.5 1.7-7.5 6-7.5 10.8s3 9.1 7.5 10.8L416 416l21.2 56.5c1.7 4.5 6 7.5 10.8 7.5s9.1-3 10.8-7.5L480 416l56.5-21.2c4.5-1.7 7.5-6 7.5-10.8s-3-9.1-7.5-10.8L480 352l-21.2-56.5c-1.7-4.5-6-7.5-10.8-7.5s-9.1 3-10.8 7.5L416 352l-56.5 21.2z"]},"bullseye":{"prefix":"fas","iconName":"bullseye","icon":[512,512,[],"f140","M448 256A192 192 0 1 0 64 256a192 192 0 1 0 384 0zM0 256a256 256 0 1 1 512 0A256 256 0 1 1 0 256zm256 80a80 80 0 1 0 0-160 80 80 0 1 0 0 160zm0-224a144 144 0 1 1 0 288 144 144 0 1 1 0-288zM224 256a32 32 0 1 1 64 0 32 32 0 1 1 -64 0z"]},"arrowRightLong":{"prefix":"fas","iconName":"arrow-right-long","icon":[512,512,["long-arrow-right"],"f178","M502.6 278.6c12.5-12.5 12.5-32.8 0-45.3l-128-128c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L402.7 224 32 224c-17.7 0-32 14.3-32 32s14.3 32 32 32l370.7 0-73.4 73.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0l128-128z"]},"khanda":{"prefix":"fas","iconName":"khanda","icon":[512,512,[9772],"f66d","M245.8 3.7c5.9-4.9 14.6-4.9 20.5 0l48 40c5.9 4.9 7.5 13.2 3.8 19.9c0 0 0 0 0 0s0 0 0 0s0 0 0 0s0 0 0 0l-.1 .1-.3 .6c-.3 .5-.7 1.3-1.2 2.3c-1 2-2.6 5-4.4 8.6c-.5 .9-.9 1.9-1.4 2.9C344.9 97.4 368 134 368 176s-23.1 78.6-57.3 97.8c.5 1 1 2 1.4 2.9c1.8 3.7 3.3 6.6 4.4 8.6c.5 1 .9 1.8 1.2 2.3l.3 .6 .1 .1s0 0 0 0s0 0 0 0c3.6 6.7 2 15-3.8 19.9L272 343.5l0 19.8 35.6-24.5 41.1-28.2c42.8-29.4 68.4-78 68.4-130c0-31.1-9.2-61.6-26.5-87.5l-2.8-4.2c-4-6-3.5-14 1.3-19.5s12.7-7 19.2-3.7L401.1 80c7.2-14.3 7.2-14.3 7.2-14.3s0 0 0 0s0 0 0 0l.1 0 .3 .2 1 .5c.8 .4 2 1.1 3.5 1.9c2.9 1.7 7 4.1 11.8 7.3c9.6 6.4 22.5 16.1 35.4 29c25.7 25.7 52.7 65.6 52.7 119.3c0 53.1-26.4 100.5-51.2 133.6c-12.6 16.7-25.1 30.3-34.5 39.7c-4.7 4.7-8.7 8.4-11.5 10.9c-1.4 1.3-2.5 2.2-3.3 2.9l-.9 .8-.3 .2-.1 .1c0 0 0 0 0 0s0 0 0 0L401.1 400l10.2 12.3c-5.1 4.3-12.4 4.9-18.2 1.6l-75.6-43-32.7 22.5 45.5 31.3c1.8-.4 3.7-.7 5.7-.7c13.3 0 24 10.7 24 24s-10.7 24-24 24c-12.2 0-22.3-9.1-23.8-21L272 423.4l0 28.9c9.6 5.5 16 15.9 16 27.7c0 17.7-14.3 32-32 32s-32-14.3-32-32c0-11.8 6.4-22.2 16-27.7l0-28.1-40.3 27.7C197.8 463.3 187.9 472 176 472c-13.3 0-24-10.7-24-24s10.7-24 24-24c2.2 0 4.4 .3 6.5 .9l45.8-31.5-32.7-22.5-75.6 43c-5.8 3.3-13 2.7-18.2-1.6L112 400c-10.2 12.3-10.2 12.3-10.3 12.3s0 0 0 0s0 0 0 0l-.1-.1-.3-.2-.9-.8c-.8-.7-1.9-1.7-3.3-2.9c-2.8-2.5-6.7-6.2-11.5-10.9c-9.4-9.4-21.9-23-34.5-39.7C26.4 324.5 0 277.1 0 224c0-53.7 26.9-93.6 52.7-119.3c12.9-12.9 25.8-22.6 35.4-29C93 72.5 97 70 99.9 68.4c1.5-.8 2.6-1.5 3.5-1.9l1-.5 .3-.2 .1 0c0 0 0 0 0 0s0 0 0 0L112 80l-7.2-14.3c6.5-3.2 14.3-1.7 19.2 3.7s5.3 13.4 1.3 19.5l-2.8 4.2C105.2 119 96 149.5 96 180.6c0 51.9 25.6 100.6 68.4 130l41.1 28.2L240 362.6l0-19.1-42.2-35.2c-5.9-4.9-7.5-13.2-3.8-19.9c0 0 0 0 0 0s0 0 0 0s0 0 0 0l.1-.1 .3-.6c.3-.5 .7-1.3 1.2-2.3c1-2 2.6-5 4.4-8.6c.5-.9 .9-1.9 1.4-2.9C167.1 254.6 144 218 144 176s23.1-78.6 57.3-97.8c-.5-1-1-2-1.4-2.9c-1.8-3.7-3.3-6.6-4.4-8.6c-.5-1-.9-1.8-1.2-2.3l-.3-.6-.1-.1s0 0 0 0s0 0 0 0s0 0 0 0c-3.6-6.7-2-15 3.8-19.9l48-40zM220.2 122.9c-17 11.5-28.2 31-28.2 53.1s11.2 41.6 28.2 53.1C227 210.2 232 190.9 232 176s-5-34.2-11.8-53.1zm71.5 106.2c17-11.5 28.2-31 28.2-53.1s-11.2-41.6-28.2-53.1C285 141.8 280 161.1 280 176s5 34.2 11.8 53.1z"]},"circleNodes":{"prefix":"fas","iconName":"circle-nodes","icon":[512,512,[],"e4e2","M418.4 157.9c35.3-8.3 61.6-40 61.6-77.9c0-44.2-35.8-80-80-80c-43.4 0-78.7 34.5-80 77.5L136.2 151.1C121.7 136.8 101.9 128 80 128c-44.2 0-80 35.8-80 80s35.8 80 80 80c12.2 0 23.8-2.7 34.1-7.6L259.7 407.8c-2.4 7.6-3.7 15.8-3.7 24.2c0 44.2 35.8 80 80 80s80-35.8 80-80c0-27.7-14-52.1-35.4-66.4l37.8-207.7zM156.3 232.2c2.2-6.9 3.5-14.2 3.7-21.7l183.8-73.5c3.6 3.5 7.4 6.7 11.6 9.5L317.6 354.1c-5.5 1.3-10.8 3.1-15.8 5.5L156.3 232.2z"]},"ghost":{"prefix":"fas","iconName":"ghost","icon":[384,512,[128123],"f6e2","M40.1 467.1l-11.2 9c-3.2 2.5-7.1 3.9-11.1 3.9C8 480 0 472 0 462.2L0 192C0 86 86 0 192 0S384 86 384 192l0 270.2c0 9.8-8 17.8-17.8 17.8c-4 0-7.9-1.4-11.1-3.9l-11.2-9c-13.4-10.7-32.8-9-44.1 3.9L269.3 506c-3.3 3.8-8.2 6-13.3 6s-9.9-2.2-13.3-6l-26.6-30.5c-12.7-14.6-35.4-14.6-48.2 0L141.3 506c-3.3 3.8-8.2 6-13.3 6s-9.9-2.2-13.3-6L84.2 471c-11.3-12.9-30.7-14.6-44.1-3.9zM160 192a32 32 0 1 0 -64 0 32 32 0 1 0 64 0zm96 32a32 32 0 1 0 0-64 32 32 0 1 0 0 64z"]},"explosion":{"prefix":"fas","iconName":"explosion","icon":[576,512,[],"e4e9","M499.6 11.3c6.7-10.7 20.5-14.5 31.7-8.5s15.8 19.5 10.6 31L404.8 338.6c2.2 2.3 4.3 4.7 6.3 7.1l97.2-54.7c10.5-5.9 23.6-3.1 30.9 6.4s6.3 23-2.2 31.5l-87 87-71.4 0c-13.2-37.3-48.7-64-90.5-64s-77.4 26.7-90.5 64l-79.6 0L42.3 363.7c-9.7-6.7-13.1-19.6-7.9-30.3s17.4-15.9 28.7-12.4l97.2 30.4c3-3.9 6.1-7.7 9.4-11.3L107.4 236.3c-6.1-10.1-3.9-23.1 5.1-30.7s22.2-7.5 31.1 .1L246 293.6c1.5-.4 3-.8 4.5-1.1l13.6-142.7c1.2-12.3 11.5-21.7 23.9-21.7s22.7 9.4 23.9 21.7l13.5 141.9L499.6 11.3zM64 448s0 0 0 0l448 0s0 0 0 0l32 0c17.7 0 32 14.3 32 32s-14.3 32-32 32L32 512c-17.7 0-32-14.3-32-32s14.3-32 32-32l32 0zM288 0c13.3 0 24 10.7 24 24l0 48c0 13.3-10.7 24-24 24s-24-10.7-24-24l0-48c0-13.3 10.7-24 24-24z"]},"wind":{"prefix":"fas","iconName":"wind","icon":[512,512,[],"f72e","M288 32c0 17.7 14.3 32 32 32l32 0c17.7 0 32 14.3 32 32s-14.3 32-32 32L32 128c-17.7 0-32 14.3-32 32s14.3 32 32 32l320 0c53 0 96-43 96-96s-43-96-96-96L320 0c-17.7 0-32 14.3-32 32zm64 352c0 17.7 14.3 32 32 32l32 0c53 0 96-43 96-96s-43-96-96-96L32 224c-17.7 0-32 14.3-32 32s14.3 32 32 32l384 0c17.7 0 32 14.3 32 32s-14.3 32-32 32l-32 0c-17.7 0-32 14.3-32 32zM128 512l32 0c53 0 96-43 96-96s-43-96-96-96L32 320c-17.7 0-32 14.3-32 32s14.3 32 32 32l128 0c17.7 0 32 14.3 32 32s-14.3 32-32 32l-32 0c-17.7 0-32 14.3-32 32s14.3 32 32 32z"]},"feather":{"prefix":"fas","iconName":"feather","icon":[512,512,[129718],"f52d","M278.5 215.6L23 471c-9.4 9.4-9.4 24.6 0 33.9s24.6 9.4 33.9 0l57-57 68 0c49.7 0 97.9-14.4 139-41c11.1-7.2 5.5-23-7.8-23c-5.1 0-9.2-4.1-9.2-9.2c0-4.1 2.7-7.6 6.5-8.8l81-24.3c2.5-.8 4.8-2.1 6.7-4l22.4-22.4c10.1-10.1 2.9-27.3-11.3-27.3l-32.2 0c-5.1 0-9.2-4.1-9.2-9.2c0-4.1 2.7-7.6 6.5-8.8l112-33.6c4-1.2 7.4-3.9 9.3-7.7C506.4 207.6 512 184.1 512 160c0-41-16.3-80.3-45.3-109.3l-5.5-5.5C432.3 16.3 393 0 352 0s-80.3 16.3-109.3 45.3L139 149C91 197 64 262.1 64 330l0 55.3L253.6 195.8c6.2-6.2 16.4-6.2 22.6 0c5.4 5.4 6.1 13.6 2.2 19.8z"]},"skull":{"prefix":"fas","iconName":"skull","icon":[512,512,[128128],"f54c","M416 398.9c58.5-41.1 96-104.1 96-174.9C512 100.3 397.4 0 256 0S0 100.3 0 224c0 70.7 37.5 133.8 96 174.9c0 .4 0 .7 0 1.1l0 64c0 26.5 21.5 48 48 48l48 0 0-48c0-8.8 7.2-16 16-16s16 7.2 16 16l0 48 64 0 0-48c0-8.8 7.2-16 16-16s16 7.2 16 16l0 48 48 0c26.5 0 48-21.5 48-48l0-64c0-.4 0-.7 0-1.1zM96 256a64 64 0 1 1 128 0A64 64 0 1 1 96 256zm256-64a64 64 0 1 1 0 128 64 64 0 1 1 0-128z"]},"handSparkles":{"prefix":"fas","iconName":"hand-sparkles","icon":[640,512,[],"e05d","M320 0c17.7 0 32 14.3 32 32l0 208c0 8.8 7.2 16 16 16s16-7.2 16-16l0-176c0-17.7 14.3-32 32-32s32 14.3 32 32l0 176c0 8.8 7.2 16 16 16s16-7.2 16-16l0-112c0-17.7 14.3-32 32-32s32 14.3 32 32l0 195.1c-11.9 4.8-21.3 14.9-25 27.8l-8.9 31.2L478.9 391C460.6 396.3 448 413 448 432c0 18.9 12.5 35.6 30.6 40.9C448.4 497.4 409.9 512 368 512l-19.2 0c-59.6 0-116.9-22.9-160-64L76.4 341c-16-15.2-16.6-40.6-1.4-56.6s40.6-16.6 56.6-1.4l60.5 57.6c0-1.5-.1-3.1-.1-4.6l0-272c0-17.7 14.3-32 32-32s32 14.3 32 32l0 176c0 8.8 7.2 16 16 16s16-7.2 16-16l0-208c0-17.7 14.3-32 32-32zm-7.3 326.6c-1.1-3.9-4.7-6.6-8.7-6.6s-7.6 2.7-8.7 6.6L288 352l-25.4 7.3c-3.9 1.1-6.6 4.7-6.6 8.7s2.7 7.6 6.6 8.7L288 384l7.3 25.4c1.1 3.9 4.7 6.6 8.7 6.6s7.6-2.7 8.7-6.6L320 384l25.4-7.3c3.9-1.1 6.6-4.7 6.6-8.7s-2.7-7.6-6.6-8.7L320 352l-7.3-25.4zM104 120l48.3 13.8c4.6 1.3 7.7 5.5 7.7 10.2s-3.1 8.9-7.7 10.2L104 168 90.2 216.3c-1.3 4.6-5.5 7.7-10.2 7.7s-8.9-3.1-10.2-7.7L56 168 7.7 154.2C3.1 152.9 0 148.7 0 144s3.1-8.9 7.7-10.2L56 120 69.8 71.7C71.1 67.1 75.3 64 80 64s8.9 3.1 10.2 7.7L104 120zM584 408l48.3 13.8c4.6 1.3 7.7 5.5 7.7 10.2s-3.1 8.9-7.7 10.2L584 456l-13.8 48.3c-1.3 4.6-5.5 7.7-10.2 7.7s-8.9-3.1-10.2-7.7L536 456l-48.3-13.8c-4.6-1.3-7.7-5.5-7.7-10.2s3.1-8.9 7.7-10.2L536 408l13.8-48.3c1.3-4.6 5.5-7.7 10.2-7.7s8.9 3.1 10.2 7.7L584 408z"]},"bomb":{"prefix":"fas","iconName":"bomb","icon":[512,512,[128163],"f1e2","M459.1 52.4L442.6 6.5C440.7 2.6 436.5 0 432.1 0s-8.5 2.6-10.4 6.5L405.2 52.4l-46 16.8c-4.3 1.6-7.3 5.9-7.2 10.4c0 4.5 3 8.7 7.2 10.2l45.7 16.8 16.8 45.8c1.5 4.4 5.8 7.5 10.4 7.5s8.9-3.1 10.4-7.5l16.5-45.8 45.7-16.8c4.2-1.5 7.2-5.7 7.2-10.2c0-4.6-3-8.9-7.2-10.4L459.1 52.4zm-132.4 53c-12.5-12.5-32.8-12.5-45.3 0l-2.9 2.9C256.5 100.3 232.7 96 208 96C93.1 96 0 189.1 0 304S93.1 512 208 512s208-93.1 208-208c0-24.7-4.3-48.5-12.2-70.5l2.9-2.9c12.5-12.5 12.5-32.8 0-45.3l-80-80zM200 192c-57.4 0-104 46.6-104 104l0 8c0 8.8-7.2 16-16 16s-16-7.2-16-16l0-8c0-75.1 60.9-136 136-136l8 0c8.8 0 16 7.2 16 16s-7.2 16-16 16l-8 0z"]},"arrowsToCircle":{"prefix":"fas","iconName":"arrows-to-circle","icon":[640,512,[],"e4bd","M9.4 9.4C21.9-3.1 42.1-3.1 54.6 9.4L160 114.7 160 96c0-17.7 14.3-32 32-32s32 14.3 32 32l0 96c0 4.3-.9 8.5-2.4 12.2c-1.6 3.7-3.8 7.3-6.9 10.3l-.1 .1c-3.1 3-6.6 5.3-10.3 6.9c-3.8 1.6-7.9 2.4-12.2 2.4l-96 0c-17.7 0-32-14.3-32-32s14.3-32 32-32l18.7 0L9.4 54.6C-3.1 42.1-3.1 21.9 9.4 9.4zM256 256a64 64 0 1 1 128 0 64 64 0 1 1 -128 0zM114.7 352L96 352c-17.7 0-32-14.3-32-32s14.3-32 32-32l96 0s0 0 0 0l.1 0c8.8 0 16.7 3.6 22.5 9.3l.1 .1c3 3.1 5.3 6.6 6.9 10.3c1.6 3.8 2.4 7.9 2.4 12.2l0 96c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-18.7L54.6 502.6c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3L114.7 352zM416 96c0-17.7 14.3-32 32-32s32 14.3 32 32l0 18.7L585.4 9.4c12.5-12.5 32.8-12.5 45.3 0s12.5 32.8 0 45.3L525.3 160l18.7 0c17.7 0 32 14.3 32 32s-14.3 32-32 32l-96 0c-8.8 0-16.8-3.6-22.6-9.3l-.1-.1c-3-3.1-5.3-6.6-6.9-10.3s-2.4-7.8-2.4-12.2l0-.1s0 0 0 0l0-96zM525.3 352L630.6 457.4c12.5 12.5 12.5 32.8 0 45.3s-32.8 12.5-45.3 0L480 397.3l0 18.7c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-96s0 0 0 0l0-.1c0-4.3 .9-8.4 2.4-12.2c1.6-3.8 3.9-7.3 6.9-10.4c5.8-5.8 13.7-9.3 22.5-9.4l.1 0s0 0 0 0l96 0c17.7 0 32 14.3 32 32s-14.3 32-32 32l-18.7 0z"]},"circleRadiation":{"prefix":"fas","iconName":"circle-radiation","icon":[512,512,[9762,"radiation-alt"],"f7ba","M256 64a192 192 0 1 1 0 384 192 192 0 1 1 0-384zm0 448A256 256 0 1 0 256 0a256 256 0 1 0 0 512zM200 256c0-20.7 11.3-38.8 28-48.5l-36-62.3c-8.8-15.3-28.7-20.8-42-9c-25.6 22.6-43.9 53.3-50.9 88.1C95.7 241.5 110.3 256 128 256l72 0zm28 48.5l-36 62.4c-8.8 15.3-3.6 35.2 13.1 40.8c16 5.4 33.1 8.3 50.9 8.3s34.9-2.9 50.9-8.3c16.7-5.6 21.9-25.5 13.1-40.8l-36-62.4c-8.2 4.8-17.8 7.5-28 7.5s-19.8-2.7-28-7.5zM312 256l72 0c17.7 0 32.3-14.5 28.8-31.8c-7-34.8-25.3-65.5-50.9-88.1c-13.2-11.7-33.1-6.3-42 9l-36 62.3c16.7 9.7 28 27.8 28 48.5zm-56 32a32 32 0 1 0 0-64 32 32 0 1 0 0 64z"]},"hammer":{"prefix":"fas","iconName":"hammer","icon":[576,512,[128296],"f6e3","M413.5 237.5c-28.2 4.8-58.2-3.6-80-25.4l-38.1-38.1C280.4 159 272 138.8 272 117.6l0-12.1L192.3 62c-5.3-2.9-8.6-8.6-8.3-14.7s3.9-11.5 9.5-14l47.2-21C259.1 4.2 279 0 299.2 0l18.1 0c36.7 0 72 14 98.7 39.1l44.6 42c24.2 22.8 33.2 55.7 26.6 86L503 183l8-8c9.4-9.4 24.6-9.4 33.9 0l24 24c9.4 9.4 9.4 24.6 0 33.9l-88 88c-9.4 9.4-24.6 9.4-33.9 0l-24-24c-9.4-9.4-9.4-24.6 0-33.9l8-8-17.5-17.5zM27.4 377.1L260.9 182.6c3.5 4.9 7.5 9.6 11.8 14l38.1 38.1c6 6 12.4 11.2 19.2 15.7L134.9 484.6c-14.5 17.4-36 27.4-58.6 27.4C34.1 512 0 477.8 0 435.7c0-22.6 10.1-44.1 27.4-58.6z"]},"staffSnake":{"prefix":"fas","iconName":"staff-snake","icon":[384,512,["rod-asclepius","rod-snake","staff-aesculapius"],"e579","M222.6 43.2l-.1 4.8L288 48c53 0 96 43 96 96s-43 96-96 96l-40 0 0-80 40 0c8.8 0 16-7.2 16-16s-7.2-16-16-16l-40 0-28 0-4.5 144 40.5 0c53 0 96 43 96 96s-43 96-96 96l-16 0 0-80 16 0c8.8 0 16-7.2 16-16s-7.2-16-16-16l-43 0-3.1 99.5L208.5 495l0 1c-.3 8.9-7.6 16-16.5 16s-16.2-7.1-16.5-16l0-1-1-31L136 464c-22.1 0-40-17.9-40-40s17.9-40 40-40l36 0-1-32-19 0c-53 0-96-43-96-96c0-47.6 34.6-87.1 80-94.7l0 94.7c0 8.8 7.2 16 16 16l16.5 0L164 128l-28 0-13.4 0c-9 18.9-28.3 32-50.6 32l-16 0c-30.9 0-56-25.1-56-56S25.1 48 56 48l8 0 8 0 89.5 0-.1-4.8L161 32c0-.7 0-1.3 0-1.9c.5-16.6 14.1-30 31-30s30.5 13.4 31 30c0 .6 0 1.3 0 1.9l-.4 11.2zM64 112a16 16 0 1 0 0-32 16 16 0 1 0 0 32z"]},"locationCrosshairs":{"prefix":"fas","iconName":"location-crosshairs","icon":[512,512,["location"],"f601","M256 0c17.7 0 32 14.3 32 32l0 34.7C368.4 80.1 431.9 143.6 445.3 224l34.7 0c17.7 0 32 14.3 32 32s-14.3 32-32 32l-34.7 0C431.9 368.4 368.4 431.9 288 445.3l0 34.7c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-34.7C143.6 431.9 80.1 368.4 66.7 288L32 288c-17.7 0-32-14.3-32-32s14.3-32 32-32l34.7 0C80.1 143.6 143.6 80.1 224 66.7L224 32c0-17.7 14.3-32 32-32zM128 256a128 128 0 1 0 256 0 128 128 0 1 0 -256 0zm128-80a80 80 0 1 1 0 160 80 80 0 1 1 0-160z"]},"chevronUp":{"prefix":"fas","iconName":"chevron-up","icon":[512,512,[],"f077","M233.4 105.4c12.5-12.5 32.8-12.5 45.3 0l192 192c12.5 12.5 12.5 32.8 0 45.3s-32.8 12.5-45.3 0L256 173.3 86.6 342.6c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3l192-192z"]},"flask":{"prefix":"fas","iconName":"flask","icon":[448,512,[],"f0c3","M288 0L160 0 128 0C110.3 0 96 14.3 96 32s14.3 32 32 32l0 132.8c0 11.8-3.3 23.5-9.5 33.5L10.3 406.2C3.6 417.2 0 429.7 0 442.6C0 480.9 31.1 512 69.4 512l309.2 0c38.3 0 69.4-31.1 69.4-69.4c0-12.8-3.6-25.4-10.3-36.4L329.5 230.4c-6.2-10.1-9.5-21.7-9.5-33.5L320 64c17.7 0 32-14.3 32-32s-14.3-32-32-32L288 0zM192 196.8L192 64l64 0 0 132.8c0 23.7 6.6 46.9 19 67.1L309.5 320l-171 0L173 263.9c12.4-20.2 19-43.4 19-67.1z"]},"circleInfo":{"prefix":"fas","iconName":"circle-info","icon":[512,512,["info-circle"],"f05a","M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512zM216 336l24 0 0-64-24 0c-13.3 0-24-10.7-24-24s10.7-24 24-24l48 0c13.3 0 24 10.7 24 24l0 88 8 0c13.3 0 24 10.7 24 24s-10.7 24-24 24l-80 0c-13.3 0-24-10.7-24-24s10.7-24 24-24zm40-208a32 32 0 1 1 0 64 32 32 0 1 1 0-64z"]}};function icon(name,cls='',size=18){const d=D[name]||D.circleInfo;const [w,h,,unicode,path]=d.icon;const paths=Array.isArray(path)?path:[path];return '<svg class="fa-icon '+cls+'" viewBox="0 0 '+w+' '+h+'" width="'+size+'" height="'+size+'" aria-hidden="true" focusable="false">'+paths.map(p=>'<path fill="currentColor" d="'+p+'"></path>').join('')+'</svg>'; }G.HonroFA={icon,data:D,license:'Font Awesome Free 6 — Icons: CC BY 4.0 / Code: MIT'};})(globalThis);
;await yieldIfNeeded();(function(G){'use strict';
// 84 approved 256px images, four scheduled jobs. All consumers share entries;
// a timeout releases the queue but keeps its image listener for a late success.
const cache=new Map(),queue=[],tracked=new WeakMap();let active=0,warming=false;
const MAX=84,TIMEOUT_MS=8000,RETRY_MS=750,MAX_TRIES=3;
const counts={requests:0,decodes:0,timeouts:0,srcWrites:0};
const connected=e=>{for(const el of e.targets)if(!el.isConnected)e.targets.delete(el);return e.targets.size>0;};
function state(el,value){if(el.dataset.imageState!==value)el.dataset.imageState=value;}
function paint(el,e){if(!el.isConnected)return;if(G.HONRO_SKILL_ICON_MANIFEST?.icons?.[el.dataset.skillIcon]?.url!==e.url){e.targets.delete(el);return;}state(el,e.state==='queued'?'loading':e.state);if(e.state==='ready'){const img=el.querySelector('img');if(img&&img.getAttribute('src')!==e.url){img.src=e.url;counts.srcWrites++;}}}
function notify(e){for(const el of e.targets)if(el.isConnected)paint(el,e);else e.targets.delete(el);if(e.state==='ready')e.targets.clear();}
function cancel(e){const job=e.job;if(!job)return;clearTimeout(job.timer);job.image.onload=job.image.onerror=null;job.image.src='';job.release();e.job=null;}
function enqueue(e,priority){clearTimeout(e.retryTimer);e.retryTimer=null;e.state='queued';priority?queue.unshift(e):queue.push(e);notify(e);pump();}
function retryLater(e,newVisit=false){
 if(e.retryTimer||!['error','timeout'].includes(e.state)||!connected(e)||e.state==='timeout'&&!newVisit||e.attempts>=MAX_TRIES&&!newVisit)return;
 e.retryTimer=setTimeout(()=>{e.retryTimer=null;if(!['error','timeout'].includes(e.state)||!connected(e))return;if(e.state==='timeout')cancel(e);if(e.attempts>=MAX_TRIES)e.attempts=0;enqueue(e,true);},Math.max(0,e.retryAt-Date.now()));
}
function pump(){while(active<4&&queue.length){const e=queue.shift();active++;e.state='loading';e.attempts++;counts.requests++;notify(e);
 const image=new Image();image.decoding='async';const job={image,released:false,timer:null,release(){if(this.released)return;this.released=true;active--;pump();}};e.job=job;
 const finish=ok=>{if(e.job!==job)return;clearTimeout(job.timer);image.onload=image.onerror=null;e.job=null;e.image=ok?image:null;e.state=ok?'ready':'error';e.retryAt=Date.now()+RETRY_MS*Math.min(e.attempts,MAX_TRIES);notify(e);job.release();if(!ok)retryLater(e);};
 image.onload=async()=>{try{counts.decodes++;await image.decode?.();finish(true);}catch{finish(false);}};image.onerror=()=>finish(false);
 job.timer=setTimeout(()=>{if(e.job!==job)return;e.state='timeout';e.retryAt=Date.now()+RETRY_MS;counts.timeouts++;notify(e);job.release();},TIMEOUT_MS);image.src=e.url;
}}
function request(url,priority=false){let e=cache.get(url);
 if(!e){
  if(cache.size>=MAX){const old=[...cache].find(([,v])=>!['loading','queued','timeout'].includes(v.state)&&!connected(v));if(old){clearTimeout(old[1].retryTimer);cache.delete(old[0]);}else return null;}
  e={url,state:'queued',attempts:0,retryAt:0,retryTimer:null,image:null,job:null,targets:new Set()};cache.set(url,e);priority?queue.unshift(e):queue.push(e);pump();
 }else if(['error','timeout'].includes(e.state)&&Date.now()>=e.retryAt){cancel(e);if(e.attempts>=MAX_TRIES)e.attempts=0;enqueue(e,priority);}
 else if(priority&&e.state==='queued'){queue.splice(queue.indexOf(e),1);queue.unshift(e);}
 return e;
}
function readyURL(id){const item=G.HONRO_SKILL_ICON_MANIFEST?.icons?.[id];return item&&cache.get(item.url)?.state==='ready'?item.url:'';}
function warm(){if(warming)return;warming=true;const idle=G.requestIdleCallback||((fn)=>setTimeout(fn,250));idle(()=>{for(const item of Object.values(G.HONRO_SKILL_ICON_MANIFEST?.icons||{}))if(item.status==='ready'&&item.url)request(item.url);});}
function load(el){const item=G.HONRO_SKILL_ICON_MANIFEST?.icons?.[el.dataset.skillIcon];if(!item||item.status!=='ready'||!item.url)return;
 const e=request(item.url,true);if(!e)return;const previous=tracked.get(el),newVisit=previous!==e;if(newVisit)previous?.targets.delete(el);tracked.set(el,e);if(e.state!=='ready')e.targets.add(el);paint(el,e);retryLater(e,newVisit);warm();
}
const intersection=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){intersection.unobserve(e.target);load(e.target);}},{rootMargin:'80px'}):null;
function scan(root){if(root.nodeType!==1)return;for(const el of [...(root.matches('[data-skill-icon]')?[root]:[]),...root.querySelectorAll('[data-skill-icon]')])if(!['ready','loading','observed'].includes(el.dataset.imageState)){el.dataset.imageState='observed';intersection?intersection.observe(el):load(el);}}
// Camp reconciliation may retain this host without touching image/decode state.
function canRetainHost(old,next){return old.matches('[data-skill-icon]')&&old.dataset.skillIcon===next.dataset.skillIcon;}
function retry(){for(const e of cache.values())if(['error','timeout'].includes(e.state)&&connected(e)){cancel(e);e.attempts=0;enqueue(e,true);}scan(document.body);}
function detach(root){if(root.nodeType!==1||root.isConnected)return;for(const el of [...(root.matches('[data-skill-icon]')?[root]:[]),...root.querySelectorAll('[data-skill-icon]')]){intersection?.unobserve(el);const e=tracked.get(el);e?.targets.delete(el);tracked.delete(el);if(e&&!connected(e)){clearTimeout(e.retryTimer);e.retryTimer=null;}}}
function start(){new MutationObserver(records=>{for(const r of records){for(const n of r.addedNodes)scan(n);for(const n of r.removedNodes)detach(n);}}).observe(document.body,{childList:true,subtree:true});scan(document.body);G.addEventListener('online',retry);}
if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
G.HonroSkillImages={readyURL,canRetainHost,scan,retry,status:()=>({complete:!!G.HONRO_SKILL_ICON_MANIFEST?.complete,cached:cache.size,failed:[...cache.values()].filter(e=>e.state==='error').length,active,queued:queue.length,timedOut:[...cache.values()].filter(e=>e.state==='timeout').length,targets:[...cache.values()].reduce((n,e)=>n+e.targets.size,0),...counts})};
})(globalThis);
;await yieldIfNeeded();(function(G){'use strict';
// Scoped armory reconciliation. Keys include action and slot so duplicate stamps
// never steal each other's nodes; ready icon subtrees retain image/decode state.
function key(node){if(node.nodeType!==1)return '';return node.id||[node.tagName,node.dataset.action||'',node.dataset.slot||'',node.dataset.skill||'',node.dataset.id||'',node.dataset.class||'',node.dataset.skillIcon||''].join('|');}
function sync(old,next){if(old.nodeType!==next.nodeType||old.nodeName!==next.nodeName){old.replaceWith(next);return;}if(old.nodeType===3){if(old.data!==next.data)old.data=next.data;return;}if(old.nodeType!==1)return;
 if(next.hasAttribute('data-camp-retain')&&old.hasAttribute('data-camp-retain')&&old.id===next.id)return;
 if(G.HonroSkillImages.canRetainHost(old,next))return;
 for(const a of [...old.attributes])if(!next.hasAttribute(a.name))old.removeAttribute(a.name);
 for(const a of next.attributes)if(old.getAttribute(a.name)!==a.value)old.setAttribute(a.name,a.value);
 const pool=[...old.childNodes];let cursor=old.firstChild;
 for(const fresh of [...next.childNodes]){const k=key(fresh);let existing=pool.find(n=>n===cursor&&n.nodeName===fresh.nodeName&&key(n)===k)||pool.find(n=>n.nodeName===fresh.nodeName&&key(n)===k);if(existing){pool.splice(pool.indexOf(existing),1);if(existing!==cursor)old.insertBefore(existing,cursor);sync(existing,fresh);cursor=existing.nextSibling;}else{old.insertBefore(fresh,cursor);}}
 for(const stale of pool)stale.remove();
}
// Keep focus local to the existing camp, including browser blur on retained-node moves.
function captureFocus(root){
 const doc=root.ownerDocument||document,active=doc.activeElement,camp=active?.closest?.('.camp-screen'),selector='button,input,select,textarea,a[href],[tabindex]';
 if(!camp||!root.contains(active)||!active.matches(selector))return()=>{};
 const group=active.closest('.node-stepper,.stat-invest-panel,.branch-tabs,.hero-tabs')||active.parentElement,row=active.closest('.tree-node-wrap');
 const candidates=[...new Set([active,...group.querySelectorAll(selector),...(row?.querySelectorAll(selector)||[])])];
 return()=>{
  if(doc.getElementById('modal')?.classList.contains('open'))return;
  const now=doc.activeElement;if(now!==active&&now!==doc.body&&now!==doc.documentElement&&now!==root)return;
  const target=candidates.find(el=>el.isConnected&&root.contains(el)&&el.closest('.camp-screen')&&!el.matches(':disabled,[aria-disabled="true"]')&&!el.closest('[hidden],[inert]')&&el.getClientRects().length&&getComputedStyle(el).visibility==='visible');
  if(target&&doc.activeElement!==target)target.focus({preventScroll:true});
 };
}
function patch(root,html){const restore=captureFocus(root),template=document.createElement('template');template.innerHTML=html;const shell=root.cloneNode(false);shell.append(template.content);sync(root,shell);G.HonroSkillImages.scan(root);restore();}
G.HonroCampRenderer={patch,captureFocus};
})(globalThis);
;await yieldIfNeeded();(function(G){'use strict';
// Preserve synchronous entry APIs. Deferred calls return without changing combat
// or saves, then resume once, only while their original UI/profile still owns them.
const pending=new WeakMap();
function cancel(app){const task=pending.get(app);if(!task)return;pending.delete(app);clearTimeout(task.reveal);task.entry?.cancel();task.node.remove();}
function defer(app,id,run,battle=null,mode='campaign'){
 const loader=G.HonroCampaignLoader;
 if(!loader||G.HONRO_EMBEDDED||app.customMap)return false;
 if(loader.has(id,mode)&&(!battle||!loader.hasBattleArt||loader.hasBattleArt(battle))){cancel(app);return false;}
 const previous=pending.get(app);if(previous?.id===id&&previous.profile===app.profile&&previous.battle===battle&&previous.mode===mode&&previous.running){previous.run=run;return true;}
 cancel(app);
 const node=document.createElement('aside');node.className='campaign-loading';node.setAttribute('role','status');
 const task={id,run,node,battle,mode,profile:app.profile,screen:app.screen,owner:app.root.firstElementChild,running:false};pending.set(app,task);
 const owns=()=>pending.get(app)===task&&app.profile===task.profile&&(!task.battle||app.profile.honroBattle===task.battle)&&app.screen===task.screen&&app.root.firstElementChild===task.owner;
 const back=()=>{const button=document.createElement('button');button.textContent='취소';button.onclick=()=>{if(pending.get(app)===task)cancel(app);};return button;};
 const start=()=>{
  if(pending.get(app)!==task||task.running)return;
  if(!owns()){cancel(app);return;}
  task.running=true;node.remove();
  task.entry=G.HonroTopview?.beginScene?.(app,owns,{id,kind:mode,back:()=>cancel(app)});
  if(!task.entry)task.reveal=setTimeout(()=>{if(owns()){node.replaceChildren(document.createTextNode('지도 응답이 늦어지고 있습니다. '),back());document.body.append(node);}},6500);
  loader.ensureStage(id,mode).then(()=>battle&&loader.ensureBattleArt?loader.ensureBattleArt(battle):undefined).then(()=>{
   if(!owns()){if(pending.get(app)===task)cancel(app);return;}
   const mount=()=>{cancel(app);task.run();};
   if(task.entry?.transfer)task.entry.transfer(mount);else mount();
   if(mode!=='practice')loader.prewarmNext(id);
  },error=>{
   if(!owns()){if(pending.get(app)===task)cancel(app);return;}
   clearTimeout(task.reveal);task.running=false;
   if(task.entry)return task.entry.fail(error,start);
   const retry=document.createElement('button');retry.textContent='다시 시도';retry.onclick=start;
   node.replaceChildren(document.createTextNode('길을 불러오지 못했습니다. '),retry,back());document.body.append(node);
  });
 };start();return true;
}
function next(app){return G.HonroJourneyContent?.next(app.profile)?.stageId||G.HonroCampaignLoader?.destination(app.profile)||1;}
G.HonroCampaignEntry={defer,cancel,next,isPending:app=>pending.has(app)};
})(globalThis);
;await yieldIfNeeded();(function(G){'use strict';
// One bounded bust crop for every HONRO portrait. Physical actors continue to
// use Scene.unit / HonroPartyVisual and are never cropped by this UI helper.
const cache=new Map(),images=new Map(),views=new WeakMap(),surfaces=new WeakMap();
const counts={requests:0,decodes:0,paints:0,fallbackPaints:0,vectorBuilds:0};
// Purpose, not screen ID, owns approved-image framing across every consumer.
const framing=Object.freeze({bust:.88,icon:1,dialogue:1,full:1});
function markup(cls,purpose='bust',slot=cls){
 if(!['archer','mage','knight','occultist'].includes(cls))return '';
 return `<span data-portrait-host="${cls}" data-portrait-framing="${purpose}" data-portrait-slot="${slot}" style="display:contents"></span>`;
}
function alphaBounds(data,width,height,limitY=height){
 let left=width,top=height,right=0,bottom=0;
 for(let y=0,end=Math.min(height,Math.ceil(limitY));y<end;y++)for(let x=0,at=(y*width)*4+3;x<width;x++,at+=4)if(data[at]>24){if(x<left)left=x;if(x>=right)right=x+1;if(y<top)top=y;bottom=y+1;}
 return right<=left?null:{left,top,right,bottom,width:right-left,height:bottom-top};
}
function vectorIdentity(u,cls){
 const id=u.summoned?null:typeof G.resolveRebuildCharacter==='function'?G.resolveRebuildCharacter(u):u.side===0?{archer:'seol_o',mage:'damheo',knight:'hwigyeom',occultist:'sodan'}[cls]:null;
 // Only the same resolved, unmodified companion body may cross team/name IDs.
 // Bosses, NPC dispatch and authored visual overrides keep their own identity.
 const shared=id&&['seol_o','damheo','hwigyeom','sodan'].includes(id)&&[0,2].includes(u.side)&&!u.boss&&!u.honroFinalBoss&&!u.honroMidboss&&!u.summoned&&!u.honroType&&!u.honroAct2&&!u.honroSpirit&&!u.honroVisualOnly&&!u.honroObjectiveTarget&&!u.honroScenePose&&!u.eaterCapturedBy;
 const key=shared?'party:'+id:JSON.stringify([cls,u.side,u.id,u.name,u.honroType,u.role,u.allyRole,!!u.boss,!!u.honroFinalBoss,!!u.honroAlly,!!u.honroCivilian,!!u.summoned,u.summonKind]);
 return {id,key};
}
function sourceFor(actor,cls,ratio){
 const u={...(actor||{}),portraitOnly:true,cls,x:0,y:0,h:100,r:22,side:actor?.side??0,dead:false,maxHp:0,angle:25,facing:1,moving:0,hurt:0,anim:0,jumping:false,airborne:false,vy:0};
 const {id,key}=vectorIdentity(u,cls);
 const cached=cache.get(key);if(cached?.ratio>=ratio)return cached;
 // The Full 3D scene has no 2D figure painter. An actor without an approved
 // portrait then keeps the neutral frame instead of throwing mid-dialogue.
 if(typeof G.HonroScene?.prototype?.unit!=='function')return null;
 counts.vectorBuilds++;const source=document.createElement('canvas');source.width=1200*ratio;source.height=1500*ratio;
 const c=source.getContext('2d'),scene=new G.HonroScene(source),origin=[600*ratio,1420*ratio],scale=7*ratio;
 c.translate(...origin);c.scale(scale,scale);scene.unit(c,u,false,0);
 const pixels=c.getImageData(0,0,source.width,source.height).data;
 const bounds=alphaBounds(pixels,source.width,source.height);if(!bounds)return null;
 const asset=G.HONRO_PARTY?.[id],head=asset?.portrait?.headBounds;
 let protectedBounds;
 if(head){const k=scale*u.h/asset.canvas.visualHeight,[ax,ay]=asset.canvas.anchor;protectedBounds={left:origin[0]+(head[0]-ax)*k,top:origin[1]+(head[1]-ay)*k,right:origin[0]+(head[2]-ax)*k,bottom:origin[1]+(head[3]-ay)*k};}
 else protectedBounds=alphaBounds(pixels,source.width,source.height,bounds.top+bounds.height*.31)||bounds;
 // Retain only the upper body, not a multi-megapixel full-body backing store.
 const padding=bounds.height*.05,left=Math.floor(Math.min(bounds.left,protectedBounds.left)-padding),top=Math.floor(Math.min(bounds.top,protectedBounds.top)-padding),right=Math.ceil(Math.max(bounds.right,protectedBounds.right)+padding),bottom=Math.ceil(Math.max(bounds.top+bounds.height*.7,protectedBounds.bottom+padding));
 const retained=document.createElement('canvas');retained.width=right-left;retained.height=bottom-top;retained.getContext('2d').drawImage(source,left,top,retained.width,retained.height,0,0,retained.width,retained.height);
 const move=b=>({...b,left:b.left-left,right:b.right-left,top:b.top-top,bottom:b.bottom-top});
 const result={source:retained,bounds:move(bounds),head:move(protectedBounds),ratio};if(!cached&&cache.size>=8)cache.delete(cache.keys().next().value);cache.set(key,result);return result;
}
function cropFor(bounds,head,width,height){
 const aspect=width/height,pad=bounds.height*.02,top=Math.min(bounds.top,head.top)-pad;
 // Frame the shoulders more closely, then expand if a wide gat/hairstyle
 // needs more room. Both sides and the very top of the head always remain safe.
 const cropHeight=Math.max(bounds.height*.4+pad,(head.right-head.left+pad*2)/aspect,head.bottom-top+pad);
 const cropWidth=cropHeight*aspect,center=(head.left+head.right)/2;
 return {x:center-cropWidth/2,y:top,width:cropWidth,height:cropHeight};
}
// A story class selects framing/color, not the identity of an absent speaker.
// Live actors retain their authored identity; only the four named companions may
// fall back to their party class when the scene has no corresponding unit.
function storyActor(who,actor,portrait=G.HONRO_STORY_PORTRAITS?.[who]){
 if(actor)return actor;
 const party={'설오':'archer','담허':'mage','휘겸':'knight','소단':'occultist'};
 if(party[who]===portrait?.class)return null;
 if(!portrait?.class||!portrait.actor)return null;
 return {...portrait.actor,id:portrait.actor?.id||`story-npc-${who}`,name:who,cls:portrait.class,side:2};
}
function vectorRatio(canvas){
 const dpr=Math.max(1,G.devicePixelRatio||1),width=Math.max(canvas.width,(canvas.clientWidth||0)*dpr),height=Math.max(canvas.height,(canvas.clientHeight||0)*dpr);
 const ratio=Math.min(1,Math.max(.25,Math.ceil(Math.max(width/250,height/300)*4)/4));
 return ratio;
}
function fallbackKey(canvas,actor,cls){return vectorIdentity({...actor,cls,side:actor?.side??0},cls).key+'|'+vectorRatio(canvas);}
function drawVector(canvas,actor,cls=actor?.cls){
 if(!canvas||!cls)return null;
 // HUD uses an 88x108 backing; dialogue uses 400x440 (up to 240x264 CSS).
 // Size for both the backing and CSS/DPR, in quarter steps to reuse the cache.
 // Large dialogue retains the original source quality and framing budget.
 const ratio=vectorRatio(canvas);
 const item=sourceFor(actor,cls,ratio),c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);if(!item)return null;
 const crop=cropFor(item.bounds,item.head,canvas.width,canvas.height);
 c.drawImage(item.source,crop.x,crop.y,crop.width,crop.height,0,0,canvas.width,canvas.height);
 return {crop,head:item.head,bounds:item.bounds};
}
const people=Object.freeze({'설오':['seoro','archer'],'담허':['damheo','mage'],'휘겸':['hwigyeom','knight'],'소단':['sodan','occultist']});
function select(base,variants={},portraitExpression,options={}){
 const requested=typeof portraitExpression==='string'&&portraitExpression?portraitExpression:'base',known=requested==='base'||Object.hasOwn(G.HONRO_PORTRAIT_VARIANTS?.variants||{},requested),candidate=variants[requested],exact=requested!=='base'&&known&&candidate?.src&&candidate.status!=='pending',identity=options.id||base.id;
 const fallback={...base,id:identity,expression:'base',neutral:!!options.neutral,npc:!!options.npc};
 return {...(exact?candidate:base),id:identity,expression:exact?requested:'base',requestedExpression:requested,fallbackReason:requested==='base'?'base':!known?'unknown-expression':exact?'exact':'unmade',neutral:!!options.neutral,npc:!!options.npc,baseAsset:exact?fallback:null};
}
function approved(actor,cls,options={}){
 // A concrete actor always wins over a speaker/class fallback. A similarly
 // classed NPC, summon or enemy must never inherit an approved protagonist.
 const who=actor?actor.name:options.identity,person=people[who];if(!person||cls!==person[1])return null;
 if(actor&&(actor.summoned||actor.honroVisualOnly||actor.eaterCapturedBy||![0,2].includes(actor.side)&&!(who==='소단'&&actor.side===1&&(actor.id==='boss'||actor.honroFinalBoss))))return null;
 const manifest=G.HONRO_STORY_PORTRAITS?.[who]?.approvedPortrait;if(manifest?.id!==person[0])return null;
 // The 3D scene has no vector unit painter. Keep its canvas subscribed to
 // the existing bounded image retry when an approved portrait is late.
 const neutral=Object.hasOwn(options,'portraitExpression')||typeof G.HonroScene?.prototype?.unit!=='function';
 const base=manifest.expressions.base;
 return base?.src?select(base,manifest.expressions,options.portraitExpression,{id:manifest.id,neutral}):null;
}
function state(canvas,value){if(canvas.dataset.portraitState!==value)canvas.dataset.portraitState=value;const busy=value==='loading'?'true':'false';if(canvas.getAttribute('aria-busy')!==busy)canvas.setAttribute('aria-busy',busy);}
function imageCrop(asset,canvas,purpose){
 if(purpose==='full')return {x:0,y:0,width:asset.width,height:asset.height};
 if(purpose==='dialogue'){
  // A large silhouette has a different job from a small face-identification card.
  // Keep the entire source width and head above a padded top; only the lower
  // body may extend behind the reading surface / viewport. Never fill-crop a hat.
  const face=asset.framing?.dialogue?.face||asset.head,aspect=canvas.width/canvas.height,pixelScale=asset.width/1024;
  const height=Math.max(asset.framing?.dialogue?.height??Math.min(face.height*5,asset.framing?.dialogue?.maxHeight||Infinity),(asset.width+64*pixelScale)/aspect),width=height*aspect;
  return {x:(asset.framing?.dialogue?.centerX??asset.width/2)-width/2,y:asset.framing?.dialogue?.top??-32*pixelScale,width,height};
 }
 const region=asset.framing?.[purpose]||asset;
 const crop=cropFor(region.bust,region.head,canvas.width,canvas.height);
 const scale=framing[purpose];
 const center=crop.x+crop.width/2;crop.width/=scale;crop.height/=scale;crop.x=center-crop.width/2;
 if(crop.width<=asset.width)crop.x=Math.max(0,Math.min(asset.width-crop.width,crop.x));
 else crop.x=(asset.width-crop.width)/2; // keep the whole wide gat inside the frame
 if(crop.height<=asset.height)crop.y=Math.max(0,Math.min(asset.height-crop.height,crop.y));
 return crop;
}
// Ready decoded pixels are bounded separately from in-flight browser decoding.
// Painted icon canvases retain their pixels after LRU eviction; only the current
// dialogue bitmap and one explicit next line protect decoded source images.
let sequence=0,dialogueEntry=null,nextEntry=null;
const budget=()=>((G.innerWidth||1024)<760?16:32)*1024*1024;
const imageKey=a=>a.src+'|'+(a.revision||a.sourceSha256||'');
const readyBytes=()=>[...images.values()].reduce((n,e)=>n+(e.state==='ready'?e.bytes:0),0);
function trimImages(){
 let bytes=readyBytes();for(const [key,e]of [...images].sort((a,b)=>a[1].used-b[1].used)){
  if(bytes<=budget()&&images.size<=13)break;if(e===dialogueEntry||e===nextEntry||e.state==='loading')continue;
  if(e.state==='ready')bytes-=e.bytes;clearTimeout(e.retryTimer);e.image=null;e.state='evicted';e.waiters.clear();images.delete(key);
 }
}
function liveWaiters(entry){for(const [canvas,v]of entry.waiters)if(!canvas.isConnected||views.get(canvas)!==v||v.entry!==entry&&v.fallbackEntry!==entry)entry.waiters.delete(canvas);return entry.waiters.size;}
function retry(entry,reopen=false){
 if(entry.retryTimer||!liveWaiters(entry)||entry.attempts>=3&&!reopen)return;
 entry.retryTimer=setTimeout(()=>{entry.retryTimer=null;if(entry.state!=='error'||!liveWaiters(entry))return;if(reopen)entry.attempts=0;startImage(entry);},Math.max(0,entry.retryAt-Date.now()));
}
function startImage(entry){
 entry.state='loading';entry.attempts++;entry.image=new Image();counts.requests++;const image=entry.image;image.decoding='async';let timer;
 for(const [canvas,v]of entry.waiters)paint(canvas,v);
 const finish=ok=>{if(entry.image!==image||entry.state!=='loading')return;clearTimeout(timer);image.onload=image.onerror=null;entry.state=ok?'ready':'error';entry.retryAt=Date.now()+750*entry.attempts;if(!ok)entry.image=null;
  liveWaiters(entry);for(const [canvas,v]of entry.waiters)paint(canvas,v);if(ok)entry.waiters.clear();else retry(entry);trimImages();
 };
 image.onerror=()=>finish(false);image.onload=async()=>{try{if(image.decode){counts.decodes++;await image.decode();}finish(true);}catch{finish(false);}};timer=setTimeout(()=>finish(false),8000);image.src=entry.asset.src;
}
function request(asset){const key=imageKey(asset);let entry=images.get(key);if(entry){entry.used=++sequence;return entry;}
 entry={asset,state:'loading',image:null,waiters:new Map(),attempts:0,retryAt:0,retryTimer:null,bytes:asset.width*asset.height*4,used:++sequence};images.set(key,entry);startImage(entry);trimImages();return entry;
}
function blank(canvas,view){if(!view.blank){canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);view.blank=true;view.paintedKey=null;}}
function paint(canvas,view){
 if(views.get(canvas)!==view)return;
 if(view.entry.state==='error'&&view.asset.baseAsset&&(!view.fallbackEntry||view.fallbackEntry.state==='evicted')){view.fallbackEntry=request(view.asset.baseAsset);view.fallbackEntry.waiters.set(canvas,view);if(view.fallbackEntry.state==='error')retry(view.fallbackEntry);}
 const exact=!view.fallbackLocked&&view.entry.state==='ready'&&view.entry.image,fallback=view.fallbackEntry?.state==='ready'&&view.fallbackEntry.image,entry=exact?view.entry:fallback?view.fallbackEntry:null,asset=exact?view.asset:fallback?view.asset.baseAsset:null;
 if(entry){
  // Once a failed variant has shown its base, keep that result for this view.
  // A background retry must not change the expression halfway through a line.
  if(!exact&&view.purpose==='dialogue')view.fallbackLocked=true;
  const crop=imageCrop(asset,canvas,view.purpose),key=[imageKey(asset),canvas.width,canvas.height,view.purpose,crop.x,crop.y,crop.width,crop.height].join('|');
  if(view.paintedKey!==key){const c=canvas.getContext('2d');c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.clearRect(0,0,canvas.width,canvas.height);c.drawImage(entry.image,crop.x,crop.y,crop.width,crop.height,0,0,canvas.width,canvas.height);c.restore();counts.paints++;view.paintedKey=key;view.blank=false;}
  const region=asset.framing?.[view.purpose]||asset;view.info={source:'approved',state:'ready',identity:asset.id,expression:asset.expression,requestedExpression:view.asset.requestedExpression,fallbackReason:exact?view.asset.fallbackReason:'network-variant',framing:view.purpose,crop,head:region.head||asset.head,bounds:region.bust||asset.bust};state(canvas,'ready');if(view.purpose==='dialogue')dialogueEntry=entry;if(exact)view.fallbackEntry?.waiters.delete(canvas);
 }else if(view.entry.state==='error'&&view.fallbackEntry?.state!=='loading'){
  if(view.asset.npc||view.asset.neutral){blank(canvas,view);view.info={...view.info,source:'neutral',state:'error'};}
  else if(view.fallbackKey!==fallbackKey(canvas,view.actor,view.cls)){view.fallbackKey=fallbackKey(canvas,view.actor,view.cls);view.info={...drawVector(canvas,view.actor,view.cls),source:'vector',state:'error'};counts.fallbackPaints++;view.entry.waiters.delete(canvas);}
  state(canvas,'error');
 }else {view.info={...view.info,state:'loading'};state(canvas,'loading');}
}
function draw(canvas,actor,cls=actor?.cls,options={}){
 if(!canvas||!cls&&!options.npcAsset)return null;const asset=options.npcAsset||approved(actor,cls,options),old=views.get(canvas);
 if(asset?.npc&&typeof Image==='undefined')return null;
 if(!asset||typeof Image==='undefined'){old?.entry.waiters.delete(canvas);old?.fallbackEntry?.waiters.delete(canvas);views.delete(canvas);return drawVector(canvas,actor,cls);}
 const purpose=Object.hasOwn(framing,options.framing)?options.framing:'bust',crop=imageCrop(asset,canvas,purpose),key=[imageKey(asset),canvas.width,canvas.height,purpose,crop.x,crop.y,crop.width,crop.height].join('|');
 if(old?.key===key&&!old.released){old.asset=asset;old.info={...old.info,requestedExpression:asset.requestedExpression,fallbackReason:old.fallbackEntry?'network-variant':asset.fallbackReason};if(purpose==='dialogue')dialogueEntry=old.fallbackLocked&&old.fallbackEntry?.state==='ready'?old.fallbackEntry:old.entry.state==='ready'?old.entry:old.fallbackEntry?.state==='ready'?old.fallbackEntry:old.entry;for(const entry of [old.entry,old.fallbackEntry])if(entry&&(entry.state==='loading'||entry.state==='error'&&(asset.npc||asset.neutral))){entry.waiters.set(canvas,old);if(entry.state==='error'&&options.reopen)retry(entry,true);}if(old.info.state==='ready')return old.info;if(old.entry.state==='ready'||old.entry.state==='error'&&!asset.npc&&!asset.neutral){old.actor=actor;paint(canvas,old);}return old.info;}
 old?.entry.waiters.delete(canvas);old?.fallbackEntry?.waiters.delete(canvas);const entry=request(asset),keep=purpose!=='dialogue'&&old?.info.identity===asset.id&&old.info.source==='approved'&&old.paintedKey,view={key,entry,asset,actor,cls,purpose,blank:!keep,paintedKey:keep?old.paintedKey:null,info:{source:keep?'approved':'neutral',state:entry.state,identity:asset.id,expression:keep?old.info.expression:asset.expression,requestedExpression:asset.requestedExpression}};views.set(canvas,view);
 if(!keep)canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);if(purpose==='dialogue')dialogueEntry=entry;
 if(entry.state!=='ready')entry.waiters.set(canvas,view);paint(canvas,view);if(entry.state==='error'&&(asset.npc||asset.neutral))retry(entry,options.reopen);trimImages();return view.info;
}
function prepareNext(app,lines,index){
 nextEntry=null;for(const [who,,meta={}]of lines.slice(index+1,index+4)){
  if(!who||['narration','document','guide'].includes(meta.kind)||G.HonroNPCPortraits?.hidden(who,meta))continue;
  const cls=G.HONRO_STORY_PORTRAITS?.[who]?.class,asset=G.HonroNPCPortraits?.resolve(app,who,meta,null)||approved(null,cls,{identity:who,portraitExpression:meta.portraitExpression});if(asset){nextEntry=request(asset);break;}
 }trimImages();
}
function mount(host,actor,cls,options={}){
 // The app survives a battle. A pooled canvas still has a parent chain
 // back to that whole screen, including the field's listeners and engine.
 const owner=host.closest('#dialogue-root,#hero-switches,#modal,.battle-screen,#app')||host.parentElement||host;
 let pool=surfaces.get(owner);if(!pool)surfaces.set(owner,pool=new Map());
 const slot=options.surface==='dialogue'?'dialogue':options.slot||options.identity||cls;let canvas=pool.get(slot);
 if(!canvas){const bust=options.framing!=='icon';canvas=document.createElement('canvas');canvas.width=options.surface==='dialogue'?400:bust?160:88;canvas.height=options.surface==='dialogue'?440:bust?192:108;canvas.className=bust?'':'portrait';if(options.surface==='dialogue')canvas.id='story-portrait-canvas';pool.set(slot,canvas);}
 const purpose=options.framing||'bust';if(canvas.dataset.portraitFraming!==purpose)canvas.dataset.portraitFraming=purpose;
 const reopen=canvas.parentNode!==host;if(reopen)host.appendChild(canvas);return draw(canvas,actor,cls,{...options,reopen});
}
function release(root){for(const canvas of root.querySelectorAll('canvas')){const view=views.get(canvas);if(!view)continue;view.released=!!view.fallbackLocked;for(const entry of [view.entry,view.fallbackEntry])if(entry){entry.waiters.delete(canvas);if(!liveWaiters(entry)){clearTimeout(entry.retryTimer);entry.retryTimer=null;}}}dialogueEntry=nextEntry=null;trimImages();}
G.addEventListener?.('resize',trimImages,{passive:true});
G.HonroPortraits=Object.freeze({draw,mount,release,prepareNext,select,markup,framing,cropFor,storyActor,approved,stats:()=>({...counts,imageEntries:images.size,pending:[...images.values()].filter(v=>v.state==='loading').length,errors:[...images.values()].filter(v=>v.state==='error').length,vectorEntries:cache.size,waiters:[...images.values()].reduce((n,v)=>n+v.waiters.size,0),decodedRgbaBytes:readyBytes(),pendingRgbaBytes:[...images.values()].filter(v=>v.state==='loading').reduce((n,v)=>n+v.bytes,0),budgetBytes:budget(),protectedRgbaBytes:[...new Set([dialogueEntry,nextEntry])].filter(v=>v?.state==='ready').reduce((n,v)=>n+v.bytes,0)})});
})(globalThis);
;await yieldIfNeeded();(function(G){'use strict';
// Display identity only. Do not rename speakers, alter actors or infer a class.
const rowIds=meta=>[meta.rowId,meta.act4PreviewRow].filter(Boolean);
function resolve(app,who,meta={},actor){
 const c=G.HONRO_NPC_PORTRAITS;if(!c||!who||['서술','기록','길 위의 기록','안내'].includes(who)||['narration','document','guide'].includes(meta.kind)||rowIds(meta).some(id=>c.withoutPortraitRows.includes(id)))return null;
 const stage=app.stage?.id||app.engine?.b.honroStage;let id;
 for(const key of rowIds(meta)){
  const row=c.rows[key];
  if(row&&row.speaker===who&&(row.stage===undefined||row.stage===Number(stage))){id=row.asset;break;}
 }
 if(!id)id=c.scenes[(meta.storyId||'')+'|'+who];
 if(!id){const binding=c.actors[stage+'|'+actor?.id];if(binding&&(binding.speaker===who||binding.aliases?.includes(who))&&(!binding.marker||app.engine?.b.honroMarkers?.some(m=>m.id===binding.marker&&m.target===actor.id)))id=binding.asset;}
 // A rescue's first-disclosure row keeps an old rowId even when its speaker
 // is substituted with the actual marker's name. Confirm that marker explicitly.
 if(!id&&stage===7){const d=c.dynamicRescues.find(d=>d.stage===stage&&(d.label===who||who==='구조한 주민'&&c.rescueAliasRows.includes(meta.rowId)&&meta.storyId===d.storyId)&&app.engine?.b.honroMarkers?.some(m=>m.action==='rescue'&&m.label===d.label&&m.target===d.actorId));if(d)id=d.portraitTemplate;}
 if(!id)id=c.named[who]; // Deliberately no generic 주민 / class fallback.
 return id&&c.assets[id]?.src?G.HonroPortraits.select(c.assets[id],c.assets[id].expressions,meta.portraitExpression,{id,npc:true,neutral:true}):null;
}
// World inspection uses the authored actor binding even when its display name differs.
function forUnit(app,actor,meta={}){if(!actor||actor.summoned||actor.honroVisualOnly||actor.eaterCapturedBy)return null;const stage=app.stage?.id||app.engine?.b.honroStage,binding=G.HONRO_NPC_PORTRAITS?.actors[stage+'|'+actor.id];return resolve(app,binding?.speaker||actor.name,meta,actor);}
const hidden=(who,meta={})=>!who||rowIds(meta).some(id=>G.HONRO_NPC_PORTRAITS?.hiddenRows.includes(id));
G.HonroNPCPortraits=Object.freeze({resolve,hidden,forUnit});
})(globalThis);
;await yieldIfNeeded();(function(G){'use strict';
const C=G.HONRO_CORE;
// Font Awesome Free 6.7.2 xmark, CC BY 4.0, Copyright Fonticons, Inc.
// https://github.com/FortAwesome/Font-Awesome/blob/6.7.2/svgs/solid/xmark.svg
G.HonroFA.data.xmark={icon:[384,512,[], 'f00d', 'M342.6 150.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192 210.7 86.6 105.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L146.7 256 41.4 361.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L192 301.3 297.4 406.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L237.3 256 342.6 150.6z']};
const translations=[[/용병/g,'동행'],[/스킬트리/g,'수련'],[/스킬/g,'기예'],[/궁극기/g,'비기'],[/패시브/g,'상시 기예'],[/액티브/g,'사용 기예'],[/마법사/g,'도사'],[/심령술사/g,'영매'],[/검사/g,'무사'],[/Lv\./g,'경지 '],[/MP 회복/g,'기력 회복'],[/\bHP\b/g,'체력'],[/\bMP\b/g,'기력'],[/\bSP로/g,'수련점으로'],[/\bSP\b/g,'수련점'],[/출전 기술/g,'갖춘 기예'],[/기술/g,'기예'],[/추천 분배/g,'고르게 익히기'],[/초기화/g,'돌려받기']];
const actionMap={'camp-branch':'branch','talent-plus':'rank-plus','talent-minus':'rank-minus','auto-train':'autotrain','choose-slot':'slot','ultimate-detail':'talent','equip-prompt':'equip'};
// Legacy campView accepts image URLs. Its detached template gets transparent
// markers only; localize replaces them with the shared retained canvas hosts.
const marker='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGBgAAAABQABpfZFQAAAAABJRU5ErkJggg==#honro-';
const portraitCache=Object.freeze(Object.fromEntries(C.CLASS_IDS.map(cls=>[cls,marker+cls])));
function portraits(){return portraitCache;}
function localize(html,profile,readOnly=false){const box=document.createElement('div');box.innerHTML=html;const walk=document.createTreeWalker(box,NodeFilter.SHOW_TEXT);while(walk.nextNode()){let n=walk.currentNode;for(const [a,b]of translations)n.nodeValue=n.nodeValue.replace(a,b);}
 for(const n of box.querySelectorAll('[aria-label],[title]')){for(const a of ['aria-label','title']){if(n.hasAttribute(a)){let v=n.getAttribute(a);for(const [x,y]of translations)v=v.replace(x,y);n.setAttribute(a,v);}}}
 for(const el of box.querySelectorAll('[data-action]')){if(actionMap[el.dataset.action])el.dataset.action=actionMap[el.dataset.action];if(el.dataset.talent)el.dataset.skill=el.dataset.talent;if(el.dataset.branch)el.dataset.id=el.dataset.branch;}
 if(readOnly)box.querySelectorAll('.skill-detail-actions,.rank-banner>span:last-child').forEach(el=>el.remove());
 // Same Arcfall geometry, less chrome: remove redundant prose, not information needed for decisions.
 for(const el of box.querySelectorAll('.micro-label,.section-caption h3>span,.section-caption>small,.ultimate-core p,.no-passives,.passive-caption>span'))el.remove();
 for(const tab of box.querySelectorAll('.hero-tab')){const cls=tab.dataset.class;const name=tab.querySelector('strong'),small=tab.querySelector('small');if(!profile.recruited.includes(cls)){tab.disabled=true;tab.setAttribute('aria-label','아직 만나지 못한 동행');name.textContent='미합류';small.textContent='';tab.querySelector('img')?.remove();tab.querySelector('.point-dot')?.remove();}}
 const nav=box.querySelector('.hero-tabs');if(nav)for(const c of ['archer','mage','knight','occultist']){const el=nav.querySelector(`[data-class=${c}]`);if(el)nav.appendChild(el);}
 for(const image of box.querySelectorAll('img')){const src=image.getAttribute('src')||'';if(!src.startsWith(marker))continue;const cls=src.slice(marker.length);image.outerHTML=G.HonroPortraits.markup(cls,'bust',image.closest('.hero-tab')?'camp-tab-'+cls:'camp-summary');}
 return box.innerHTML;
}
function camp(profile,cls,header,branch){
 const view=localize(C.campView(profile,cls,portraits(),header,branch),profile);
 return profile.honroBattle?view.replace('<section class="hero-summary">','<p class="camp-resume-note" role="note">진행 중인 전투가 있습니다. 수련·되돌리기·갖춘 기예 변경은 다시 걷기나 다음 장부터 적용됩니다. 이어서 걷기는 저장된 체력·기력·소모품·행동 상태와 기예를 그대로 이어갑니다.</p><section class="hero-summary">'):view;
}
function talent(profile,id,readOnly=false){const s=C.SKILLS[id];const text=localize(s.ultimate?C.ultimateView(profile,s.cls,''):C.talentView(profile,id,''),profile,readOnly);return readOnly||G.HonroApp?.screen!=='camp'||!G.HonroRestJourney?.canPractice(G.HonroApp)?text:
 text.replace('<div class="skill-modal-body" tabindex="0">',match=>match+`<button data-action="practice-skill" data-skill="${id}">기예 체험해보기</button>`);}
/** The original Arcfall battle-bottom geometry, localized to Honro. */
function bottom(){
 const I=G.HonroFA?.icon||((n,c,s)=>''),vitals=[['hp','체력',''],['mp','기력','mp'],['move','이동도','movement']];
 return `<footer class="battle-bottom arcfall-hud honro-compact-hud" id="battle-bottom">
 <div class="hud-roster"><div class="hero-switches" id="hero-switches"></div><div id="combat-status" class="combat-status"></div></div>
 <div class="hud-vitals">${vitals.map(([id,name,style])=>`<div class="hpmp" data-vital="${id}"><div class="meter ${style}" role="group" aria-labelledby="${id}-name ${id}-label"><i id="${id}-fill"></i><label><span class="vital-name" id="${id}-name">${name}</span><span id="${id}-label"></span></label></div></div>`).join('')}</div>
 <div class="hud-controls-row">
  <div class="joystick" id="joystick" role="application" aria-label="위아래로 시작하면 제자리 조준, 다른 방향으로 시작하면 이동과 조준"><span class="stick-mode">이동 · 조준</span><div class="joystick-ring"><i id="stick-knob"></i><span class="axis-h"></span><span class="axis-v"></span></div><span class="stick-value" id="move-left"></span><div class="wind-gauge" role="meter" aria-label="바람" aria-valuemin="-30" aria-valuemax="30" aria-valuenow="0"><span class="wind-gauge-track"><i id="wind-left"></i><i id="wind-right"></i><b></b></span><small id="wind-value">바람 0</small></div></div>
 <div class="skill-strip" id="combat-skills"></div>
 <div class="radial-actions"><div class="shot-readout" id="read-aim"></div>
 <button class="icon-btn honro-search" data-action="search" aria-label="수색 · 이번 차례 공격 대신 이동력 1.6배" aria-pressed="false" aria-keyshortcuts="R" data-tooltip="이번 차례 공격·기예·소모품을 포기하고 이동력 1.6배로 이동합니다. 선택 후에는 되돌릴 수 없습니다." data-shortcut="R">${I('personRunning','',18)}<span>수색</span></button>
 <button class="icon-btn honro-defend" data-action="defend" aria-label="방어하며 기력 회복 후 턴 종료" aria-keyshortcuts="F" data-tooltip="방어하며 기력을 회복하고 행동을 마칩니다." data-shortcut="F">${I('shieldHalved','',18)}<span>방어</span></button>
 <button id="drop" disabled class="fire-button movement-button drop-button" data-action="drop" aria-label="발판 아래로 내려가기" data-tooltip="통과 가능한 발판 아래로 내려갑니다. 단단한 땅에서는 사용할 수 없습니다." data-shortcut="Alt" aria-keyshortcuts="Alt"><span class="fire-inner">${I('arrowUp','drop-arrow',18)}<span>내려가기</span></span></button>
 <button id="jump" class="fire-button movement-button jump-button" aria-label="도약" data-tooltip="이동 모드에서 Space로 도약합니다. 착지한 뒤 사용할 수 있습니다." data-shortcut="Space"><span class="fire-inner">${I('arrowUp','',18)}<span>도약</span></span></button>
 <button id="fire" class="fire-button" aria-label="조준 모드에서 누른 채 충전, 손을 떼어 발사" data-tooltip="조준 모드에서 누른 채 힘을 모으고, 떼면 선택한 기예를 발사합니다." data-shortcut="Space"><svg class="charge-dial" viewBox="0 0 100 100" aria-hidden="true"><circle class="charge-track" cx="50" cy="50" r="46"/><circle class="charge-history" cx="50" cy="50" r="37" pathLength="100"/><circle class="charge-live" cx="50" cy="50" r="46" pathLength="100"/></svg><span class="fire-inner">${I('crosshairs','',19)}<span class="fire-label">발사</span></span></button>
 </div></div></footer>`;
}
G.HonroUI={camp,talent,bottom,portraits,localize,slotLibrary:(p,c,i,selected='')=>localize(C.slotLibrary(p,c,i,'',selected),p),equipChoice:(p,c,id,i)=>localize(C.equipChoiceView(p,c,id,'',i),p)};
})(globalThis);
;await yieldIfNeeded();
