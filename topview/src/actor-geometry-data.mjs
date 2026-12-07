// Generated from topview/assets/characters3d/manifest.json.
// Regenerate with node topview/tools/build-actor-geometry.mjs.
export const actorGeometryMetadata={
  "seolo": {
    "version": 1,
    "profile": "seolo",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.02,
      1.76,
      0.24
    ],
    "effectCenter": 0.53,
    "downAxis": [
      -0.794382,
      -0.607419,
      0
    ],
    "source": "art/characters3d/seolo/character.json",
    "sockets": {
      "source": "seolo-launch.mjs authored V3.1",
      "fallback": null
    },
    "hero": true,
    "asset": "topview/assets/characters3d/seolo.glb",
    "downed": {
      "groundOffset": 0.221285,
      "groundOffsets": [
        -0.001703,
        -0.001061,
        -0.000071,
        -0.002096,
        -0.002521,
        -0.003051,
        -0.001615,
        0.043185,
        0.154503,
        0.290063,
        0.221285
      ],
      "parts": [
        [
          0.198086,
          0.176692,
          0.542687,
          0.1632
        ],
        [
          0.037503,
          0.081435,
          0.559158,
          0.1632
        ],
        [
          -0.12308,
          -0.013823,
          0.57563,
          0.1632
        ],
        [
          -0.283663,
          -0.10908,
          0.592101,
          0.1632
        ],
        [
          -0.445207,
          -0.232603,
          0.617445,
          0.1632
        ],
        [
          -0.60675,
          -0.356126,
          0.642788,
          0.1632
        ],
        [
          -0.768294,
          -0.479649,
          0.668132,
          0.1632
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/seolo.glb",
        "sha256": "88c937e70722e8a68e009d01ec8f3e85a577d907813e74d130c2161f8c62bf2d",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "seolo"
  },
  "damheo": {
    "version": 1,
    "profile": "damheo",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.02,
      1.7,
      0.24
    ],
    "effectCenter": 0.53,
    "downAxis": [
      -0.592522,
      0.805554,
      0
    ],
    "source": "art/characters3d/damheo/damheo.blend",
    "sockets": {
      "source": "topview/assets/characters3d/damheo.glb",
      "sha256": "962356b3fdd23e76d5ea1b7d2cdecb322f6d3c6b108ef39ecc9fc7e7517ab189",
      "axes": "glTF +Y up, +Z forward; metres from actor foot",
      "names": {
        "staffGrip": "StaffGrip",
        "staffFoot": "StaffFoot",
        "staffFork": "StaffFork",
        "palm": "PalmCast",
        "gourd": "Gourd",
        "gourdMouth": "GourdMouth",
        "totem": "TotemRelease"
      },
      "stowed": {
        "staffGrip": [
          0.230733,
          0.936676,
          0.078117
        ],
        "staffFoot": [
          0.342,
          0.008606,
          0.133
        ],
        "staffFork": [
          0.255285,
          1.432937,
          0.028651
        ],
        "palm": [
          -0.210663,
          0.782844,
          0.098447
        ],
        "gourd": [
          -0.146846,
          0.874236,
          0.132152
        ],
        "gourdMouth": [
          -0.146741,
          0.880234,
          0.132255
        ],
        "totem": [
          -0.218105,
          0.77053,
          0.093975
        ]
      },
      "casts": {
        "Cast": {
          "clip": "Cast",
          "phase": 0.53,
          "socket": "PalmCast",
          "origin": [
            -0.279458,
            1.069562,
            0.404183
          ],
          "trace": [
            [
              -0.350399,
              1.010942,
              0.260209
            ],
            [
              -0.307602,
              1.043519,
              0.374353
            ],
            [
              -0.279458,
              1.069562,
              0.404183
            ],
            [
              -0.305614,
              1.090118,
              0.400555
            ],
            [
              -0.332946,
              1.03821,
              0.378307
            ]
          ]
        },
        "WaveCast": {
          "clip": "WaveCast",
          "phase": 0.53,
          "socket": "PalmCast",
          "origin": [
            -0.367998,
            1.172596,
            0.401758
          ],
          "trace": [
            [
              -0.422584,
              1.205742,
              0.319453
            ],
            [
              -0.38909,
              1.179658,
              0.396612
            ],
            [
              -0.367998,
              1.172596,
              0.401758
            ],
            [
              -0.343588,
              1.12719,
              0.404772
            ],
            [
              -0.335644,
              1.02759,
              0.385955
            ]
          ]
        },
        "GourdThrow": {
          "clip": "GourdThrow",
          "phase": 0.49,
          "socket": "GourdMouth",
          "origin": [
            -0.254884,
            1.245633,
            0.525478
          ],
          "trace": [
            [
              -0.312503,
              1.355984,
              0.062229
            ],
            [
              -0.284678,
              1.308382,
              0.352423
            ],
            [
              -0.254884,
              1.245633,
              0.525478
            ],
            [
              -0.106843,
              0.828776,
              0.193641
            ],
            [
              -0.104449,
              0.806873,
              0.166187
            ]
          ]
        },
        "Plant": {
          "clip": "Plant",
          "phase": 0.54,
          "socket": "TotemRelease",
          "origin": [
            -0.290137,
            0.192195,
            0.496006
          ],
          "trace": [
            [
              -0.283423,
              0.540483,
              0.429012
            ],
            [
              -0.292147,
              0.309322,
              0.458266
            ],
            [
              -0.290137,
              0.192195,
              0.496006
            ],
            [
              -0.301685,
              0.330822,
              0.321384
            ],
            [
              -0.284833,
              0.469862,
              0.225878
            ]
          ]
        }
      },
      "staffContacts": {
        "Idle": [
          [
            0,
            1
          ]
        ],
        "Walk": [
          [
            0,
            0.49
          ],
          [
            0.94,
            1
          ]
        ]
      }
    },
    "hero": true,
    "asset": "topview/assets/characters3d/damheo.glb",
    "downed": {
      "groundOffset": 0.079615,
      "groundOffsets": [
        -0.002905,
        -0.002219,
        0.054683,
        0.175553,
        0.290888,
        0.385186,
        0.226561,
        0.231669,
        0.166489,
        0.072086,
        0.079615
      ],
      "parts": [
        [
          0.128288,
          -0.422708,
          0.171615,
          0.1632
        ],
        [
          -0.008978,
          -0.231008,
          0.204281,
          0.1632
        ],
        [
          -0.146245,
          -0.039307,
          0.236948,
          0.1632
        ],
        [
          -0.283512,
          0.152393,
          0.269615,
          0.1632
        ],
        [
          -0.405689,
          0.318496,
          0.250501,
          0.1632
        ],
        [
          -0.527866,
          0.4846,
          0.231387,
          0.1632
        ],
        [
          -0.650043,
          0.650704,
          0.212273,
          0.1632
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/damheo.glb",
        "sha256": "962356b3fdd23e76d5ea1b7d2cdecb322f6d3c6b108ef39ecc9fc7e7517ab189",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "damheo"
  },
  "hwigyeom": {
    "version": 1,
    "profile": "hwigyeom",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.02,
      1.94,
      0.27
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.412047,
      0.911163,
      0
    ],
    "source": "art/characters3d/hwigyeom/hwigyeom.blend",
    "sockets": {
      "source": "topview/assets/characters3d/hwigyeom.glb",
      "sha256": "e4366af32153b073fd95d86193994de28dd691ba394f2a81642e8e37ca7c1620",
      "clip": "Idle",
      "phase": 0,
      "axes": "glTF +Y up, +Z forward; positions in metres relative to actor foot",
      "names": {
        "grip": "SwordGrip",
        "tip": "SwordTip",
        "edge": "SwordEdge",
        "heel": "SwordHeel",
        "mouth": "SheathMouth",
        "stow": "SwordStow"
      },
      "stowed": {
        "grip": [
          0.227854,
          1.032577,
          0.081761
        ],
        "tip": [
          0.428832,
          0.616261,
          -0.578601
        ],
        "edge": [
          0.364668,
          0.758908,
          -0.364571
        ],
        "heel": [
          0.254389,
          1.001085,
          0.002299
        ],
        "mouth": [
          0.248247,
          0.98386,
          0.012625
        ],
        "stow": [
          0.227853,
          1.032576,
          0.081761
        ]
      },
      "markers": {
        "Slash": {
          "phase": 0.3,
          "grip": [
            -0.090365,
            1.02029,
            0.538554
          ],
          "tip": [
            -0.143505,
            0.994245,
            1.342473
          ],
          "edge": [
            -0.132837,
            1.002844,
            1.077735
          ],
          "heel": [
            -0.112568,
            1.017536,
            0.625211
          ],
          "trace": [
            [
              0.626831,
              1.09557,
              1.030986
            ],
            [
              0.288361,
              1.051684,
              1.273196
            ],
            [
              -0.007606,
              1.011048,
              1.343326
            ],
            [
              -0.17128,
              0.99472,
              1.337685
            ],
            [
              -0.310894,
              0.956695,
              1.286242
            ],
            [
              -0.564576,
              0.879153,
              1.167235
            ],
            [
              -0.875223,
              0.903507,
              0.96548
            ],
            [
              -1.086598,
              0.937627,
              0.758447
            ],
            [
              -1.180273,
              0.950095,
              0.641299
            ]
          ]
        },
        "BackSlash": {
          "phase": 0.42,
          "grip": [
            -0.085404,
            1.016909,
            0.53822
          ],
          "tip": [
            -0.12231,
            0.985184,
            1.342844
          ],
          "edge": [
            -0.116987,
            0.995593,
            1.07801
          ],
          "heel": [
            -0.105853,
            1.013396,
            0.62528
          ],
          "trace": [
            [
              -0.940419,
              0.929898,
              0.899569
            ],
            [
              -0.677379,
              0.9289,
              1.104671
            ],
            [
              -0.393104,
              0.947109,
              1.267249
            ],
            [
              -0.195714,
              0.898695,
              1.330929
            ],
            [
              -0.062545,
              0.958515,
              1.332321
            ],
            [
              0.167434,
              1.006189,
              1.309097
            ],
            [
              0.516451,
              1.039466,
              1.152277
            ],
            [
              0.778795,
              1.090647,
              0.884856
            ],
            [
              0.885168,
              1.109651,
              0.672348
            ]
          ]
        },
        "Spin": {
          "phase": 0.48,
          "grip": [
            0.47872,
            1.02957,
            -0.252911
          ],
          "tip": [
            1.227554,
            0.952955,
            -0.541298
          ],
          "edge": [
            0.983856,
            0.978552,
            -0.440155
          ],
          "heel": [
            0.566431,
            1.022197,
            -0.269107
          ],
          "trace": [
            [
              1.156546,
              1.05905,
              0.488804
            ],
            [
              1.280736,
              1.015826,
              0.134078
            ],
            [
              1.289151,
              0.903948,
              -0.078874
            ],
            [
              1.289483,
              0.95693,
              -0.230863
            ],
            [
              1.24856,
              0.951197,
              -0.472822
            ],
            [
              1.023152,
              0.950518,
              -0.876811
            ],
            [
              0.392801,
              0.952729,
              -1.268167
            ],
            [
              -0.523704,
              0.950544,
              -1.199402
            ],
            [
              -1.201808,
              0.977577,
              -0.558295
            ]
          ]
        },
        "Rush": {
          "phase": 0.62,
          "grip": [
            -0.090682,
            1.017915,
            0.539412
          ],
          "tip": [
            -0.14574,
            0.988071,
            1.34307
          ],
          "edge": [
            -0.134441,
            0.997874,
            1.0784
          ],
          "heel": [
            -0.113091,
            1.014639,
            0.625998
          ],
          "trace": [
            [
              0.352633,
              0.973741,
              1.24034
            ],
            [
              0.151246,
              0.979954,
              1.310318
            ],
            [
              -0.013197,
              0.985688,
              1.338763
            ],
            [
              -0.105078,
              0.990168,
              1.344257
            ],
            [
              -0.216034,
              0.979893,
              1.335105
            ],
            [
              -0.502372,
              0.928703,
              1.270632
            ],
            [
              -0.846201,
              0.878997,
              1.105195
            ],
            [
              -1.049684,
              0.855465,
              0.94618
            ],
            [
              -1.099255,
              0.848572,
              0.897706
            ]
          ]
        },
        "Dive": {
          "phase": 0.72,
          "grip": [
            -0.2892,
            0.983135,
            0.422465
          ],
          "tip": [
            -0.23536,
            0.294554,
            0.838092
          ],
          "edge": [
            -0.253412,
            0.524423,
            0.707295
          ],
          "heel": [
            -0.284173,
            0.916419,
            0.48191
          ],
          "trace": [
            [
              -1.194291,
              1.393385,
              0.510171
            ],
            [
              -1.070381,
              0.89426,
              0.641154
            ],
            [
              -0.773054,
              0.524598,
              0.748052
            ],
            [
              -0.454314,
              0.346025,
              0.812104
            ],
            [
              -0.259953,
              0.29542,
              0.830936
            ],
            [
              -0.217135,
              0.313182,
              0.877535
            ],
            [
              -0.311874,
              0.438759,
              1.042782
            ],
            [
              -0.563928,
              0.651733,
              1.168917
            ],
            [
              -0.864822,
              0.817323,
              1.105126
            ]
          ]
        },
        "Wave": {
          "phase": 0.37,
          "grip": [
            -0.261328,
            1.280362,
            0.498618
          ],
          "tip": [
            -0.223883,
            1.327286,
            1.302474
          ],
          "edge": [
            -0.236263,
            1.305055,
            1.038606
          ],
          "heel": [
            -0.25741,
            1.269074,
            0.587315
          ],
          "trace": [
            [
              -0.368996,
              2.042614,
              0.889931
            ],
            [
              -0.296576,
              1.713895,
              1.159786
            ],
            [
              -0.242735,
              1.425462,
              1.280293
            ],
            [
              -0.219839,
              1.321648,
              1.302919
            ],
            [
              -0.100035,
              1.271,
              1.27975
            ],
            [
              0.09708,
              1.079649,
              1.187021
            ],
            [
              0.157888,
              0.725925,
              1.015794
            ],
            [
              0.003452,
              0.431208,
              0.882152
            ],
            [
              -0.181606,
              0.305283,
              0.833386
            ]
          ]
        }
      }
    },
    "hero": true,
    "asset": "topview/assets/characters3d/hwigyeom.glb",
    "downed": {
      "groundOffset": 0.121219,
      "groundOffsets": [
        -0.003093,
        -0.002209,
        -0.001887,
        -0.001635,
        -0.003003,
        -0.000252,
        0.038177,
        0.117029,
        0.120456,
        0.115725,
        0.121219
      ],
      "parts": [
        [
          -0.08297,
          -0.337804,
          0.221231,
          0.1836
        ],
        [
          0.046547,
          -0.143889,
          0.256462,
          0.1836
        ],
        [
          0.176064,
          0.050027,
          0.291693,
          0.1836
        ],
        [
          0.305581,
          0.243942,
          0.326925,
          0.1836
        ],
        [
          0.397116,
          0.446353,
          0.373461,
          0.1836
        ],
        [
          0.488651,
          0.648765,
          0.419997,
          0.1836
        ],
        [
          0.580186,
          0.851176,
          0.466533,
          0.1836
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/hwigyeom.glb",
        "sha256": "e4366af32153b073fd95d86193994de28dd691ba394f2a81642e8e37ca7c1620",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "hwigyeom"
  },
  "sodan": {
    "version": 1,
    "profile": "sodan",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.02,
      1.62,
      0.23
    ],
    "effectCenter": 0.53,
    "downAxis": [
      -0.693573,
      0.720386,
      0
    ],
    "source": "art/characters3d/sodan/sodan.blend",
    "sockets": {
      "source": "topview/assets/characters3d/sodan.glb",
      "sha256": "30340bf147b134d35a305c93d2f84b6b8376a4171bc6ab802ffaa9d8d4cd7c2a",
      "axes": "glTF +Y up, +Z forward; metres from actor foot",
      "names": {
        "bellGrip": "BellGrip",
        "bellLip": "BellLip",
        "bellClapper": "BellClapper",
        "bellTassel": "BellTassel",
        "dangiLeft": "DangiLeft",
        "dangiRight": "DangiRight",
        "palm": "SpiritPalm",
        "ward": "WardPalm",
        "paper": "PaperCast",
        "paperStow": "PaperStow"
      },
      "stowed": {
        "bellGrip": [
          0.219382,
          0.803711,
          0.115121
        ],
        "bellLip": [
          0.268779,
          0.660097,
          0.075322
        ],
        "bellClapper": [
          0.258082,
          0.691198,
          0.083941
        ],
        "bellTassel": [
          0.312479,
          0.695588,
          0.06461
        ],
        "dangiLeft": [
          -0.041235,
          1.426858,
          -0.060495
        ],
        "dangiRight": [
          -0.047226,
          1.428101,
          -0.053526
        ],
        "palm": [
          -0.245398,
          0.755305,
          0.10655
        ],
        "ward": [
          0.241492,
          0.806432,
          0.122041
        ],
        "paper": [
          -0.242585,
          0.744219,
          0.108337
        ],
        "paperStow": [
          -0.102888,
          0.815673,
          0.149107
        ]
      },
      "casts": {
        "BellRite": {
          "clip": "BellRite",
          "phase": 0.44,
          "socket": "BellLip",
          "origin": [
            0.291391,
            1.345552,
            0.450866
          ],
          "trace": [
            [
              0.299359,
              1.082111,
              0.347668
            ],
            [
              0.384466,
              1.305749,
              0.4471
            ],
            [
              0.291391,
              1.345552,
              0.450866
            ],
            [
              0.366585,
              1.335761,
              0.457191
            ],
            [
              0.338155,
              1.223278,
              0.413253
            ]
          ]
        },
        "Spirit": {
          "clip": "Spirit",
          "phase": 0.53,
          "socket": "SpiritPalm",
          "origin": [
            -0.279158,
            1.200451,
            0.471154
          ],
          "trace": [
            [
              -0.300547,
              1.078038,
              0.45467
            ],
            [
              -0.286893,
              1.169944,
              0.471166
            ],
            [
              -0.279158,
              1.200451,
              0.471154
            ],
            [
              -0.286268,
              1.166602,
              0.466269
            ],
            [
              -0.299254,
              1.066786,
              0.444548
            ]
          ]
        },
        "Curse": {
          "clip": "Curse",
          "phase": 0.51,
          "socket": "PaperCast",
          "origin": [
            -0.000323,
            0.854473,
            0.222365
          ],
          "trace": [
            [
              -0.284378,
              1.01615,
              0.304402
            ],
            [
              -0.090454,
              0.91985,
              0.250677
            ],
            [
              -0.000323,
              0.854473,
              0.222365
            ],
            [
              -0.063278,
              0.902863,
              0.246715
            ],
            [
              -0.230283,
              0.987359,
              0.283631
            ]
          ]
        },
        "Summon": {
          "clip": "Summon",
          "phase": 0.57,
          "socket": "SpiritPalm",
          "origin": [
            -0.367265,
            0.605117,
            0.593881
          ],
          "trace": [
            [
              -0.33622,
              0.641862,
              0.484087
            ],
            [
              -0.358877,
              0.61532,
              0.563646
            ],
            [
              -0.367265,
              0.605117,
              0.593881
            ],
            [
              -0.354255,
              0.621034,
              0.546862
            ],
            [
              -0.32192,
              0.658781,
              0.432661
            ]
          ]
        },
        "Ward": {
          "clip": "Ward",
          "phase": 0.55,
          "socket": "BellLip",
          "origin": [
            0,
            0.8542,
            0.222222
          ],
          "trace": [
            [
              0.154075,
              0.88189,
              0.289709
            ],
            [
              0.029095,
              0.871135,
              0.247273
            ],
            [
              0,
              0.8542,
              0.222222
            ],
            [
              0.029356,
              0.869847,
              0.246343
            ],
            [
              0.156331,
              0.867099,
              0.278639
            ]
          ]
        }
      }
    },
    "hero": true,
    "asset": "topview/assets/characters3d/sodan.glb",
    "downed": {
      "groundOffset": 0.070307,
      "groundOffsets": [
        -0.002835,
        -0.002497,
        -0.002089,
        -0.000841,
        -0.000151,
        0.000992,
        0.05648,
        0.052536,
        0.009538,
        0.058334,
        0.070307
      ],
      "parts": [
        [
          0.23452,
          -0.489868,
          0.209652,
          0.1564
        ],
        [
          0.084246,
          -0.333785,
          0.223204,
          0.1564
        ],
        [
          -0.066028,
          -0.177701,
          0.236755,
          0.1564
        ],
        [
          -0.216302,
          -0.021618,
          0.250307,
          0.1564
        ],
        [
          -0.362221,
          0.129942,
          0.233657,
          0.1564
        ],
        [
          -0.50814,
          0.281502,
          0.217007,
          0.1564
        ],
        [
          -0.654059,
          0.433062,
          0.200357,
          0.1564
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/sodan.glb",
        "sha256": "30340bf147b134d35a305c93d2f84b6b8376a4171bc6ab802ffaa9d8d4cd7c2a",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "sodan"
  },
  "hound": {
    "version": 1,
    "profile": "hound",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.36,
      1.04,
      0.24,
      0.17,
      [
        0.44,
        0.8,
        0.19
      ]
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.231022,
      0.972949,
      0
    ],
    "source": "experiments/act1-monsters/model/hound.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "asset": "topview/assets/characters3d/hound.glb",
    "downed": {
      "groundOffset": 0.127547,
      "groundOffsets": [
        -0.000383,
        -0.000459,
        -0.000224,
        -0.000153,
        -0.000208,
        -0.000448,
        -0.000092,
        0.0008,
        0.070751,
        0.115094,
        0.127547
      ],
      "parts": [
        [
          0.320748,
          -0.1375,
          0.222976,
          0.1632
        ],
        [
          0.370374,
          0.0715,
          0.244441,
          0.1632
        ],
        [
          0.42,
          0.2805,
          0.265906,
          0.1632
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/hound.glb",
        "sha256": "7224993975493df6b9727890f650d9282e8353d1900d1aa22636bc7933b89cd1",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "hound"
  },
  "crow": {
    "version": 1,
    "profile": "crow",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.23,
      0.81,
      0.18,
      0.095,
      [
        0.21,
        0.62,
        0.14
      ]
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.154601,
      0.987977,
      0
    ],
    "source": "experiments/act1-monsters/model/crow.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "asset": "topview/assets/characters3d/crow.glb",
    "downed": {
      "groundOffset": 0.219483,
      "groundOffsets": [
        -0.107283,
        -0.110118,
        -0.094057,
        -0.058427,
        -0.006925,
        0.052792,
        0.110558,
        0.15839,
        0.192329,
        0.212444,
        0.219483
      ],
      "parts": [
        [
          0.043666,
          -0.2052,
          0.298764,
          0.13
        ],
        [
          0.068938,
          -0.0437,
          0.331949,
          0.13
        ],
        [
          0.09421,
          0.1178,
          0.365134,
          0.13
        ],
        [
          0.119482,
          0.279299,
          0.39832,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/crow.glb",
        "sha256": "38d6efae3d4e4b8b4734a08041f53b0604f47185c1e4db494f4fa84fcaac9e77",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "crow"
  },
  "boar": {
    "version": 1,
    "profile": "boar",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.16,
      1.04,
      0.28,
      0.19,
      [
        0.43,
        0.5,
        0.23
      ]
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.199416,
      0.979915,
      0
    ],
    "source": "experiments/act1-monsters/model/boar.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "asset": "topview/assets/characters3d/boar.glb",
    "downed": {
      "groundOffset": 0.26958,
      "groundOffsets": [
        -0.00037,
        0.000832,
        0.008193,
        0.013323,
        0.01332,
        0.042285,
        0.117455,
        0.186847,
        0.236894,
        0.264456,
        0.26958
      ],
      "parts": [
        [
          0.172991,
          -0.1235,
          0.312911,
          0.1904
        ],
        [
          0.209036,
          0.053625,
          0.330397,
          0.1904
        ],
        [
          0.245082,
          0.23075,
          0.347883,
          0.1904
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/boar.glb",
        "sha256": "ecf40cd3f94623bac31fac6daaa7a76b1a2e10fae3c24f609a28db4fce5512f1",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "boar"
  },
  "stag": {
    "version": 1,
    "profile": "stag",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.63,
      1.15,
      0.22,
      0.2,
      [
        0.41,
        1.27,
        0.21
      ]
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.161402,
      0.986889,
      0
    ],
    "source": "experiments/act1-monsters/model/stag.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "asset": "topview/assets/characters3d/stag.glb",
    "downed": {
      "groundOffset": 0.023642,
      "groundOffsets": [
        -0.007774,
        -0.007094,
        0.000037,
        0.019403,
        0.020155,
        0.019826,
        0.020258,
        0.020996,
        0.020145,
        0.019889,
        0.023642
      ],
      "parts": [
        [
          0.383871,
          -0.1444,
          0.167951,
          0.1496
        ],
        [
          0.414945,
          0.0456,
          0.181415,
          0.1496
        ],
        [
          0.446019,
          0.2356,
          0.194878,
          0.1496
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/stag.glb",
        "sha256": "83919fb3b9e36f9e7022e85fdd895041aafe03fb54f41e7402d95f53f3425890",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "stag"
  },
  "bat": {
    "version": 1,
    "profile": "bat",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.14,
      0.63,
      0.115,
      0.08,
      [
        0.16,
        0.44,
        0.13
      ]
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.232669,
      0.972556,
      0
    ],
    "source": "experiments/act1-monsters/model/bat.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "asset": "topview/assets/characters3d/bat.glb",
    "downed": {
      "groundOffset": 0.142779,
      "groundOffsets": [
        -0.17576,
        0.058767,
        -0.059243,
        -0.124465,
        -0.07619,
        -0.020118,
        0.050491,
        0.0812,
        0.115029,
        0.135538,
        0.142779
      ],
      "parts": [
        [
          0.00018,
          -0.08918,
          0.160272,
          0.13
        ],
        [
          0.027284,
          0.024115,
          0.198316,
          0.13
        ],
        [
          0.054388,
          0.13741,
          0.23636,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/bat.glb",
        "sha256": "60c1cf12d35b0e352fcc130b38acae481b602cb0a5a3cc5824405ab6a3b8a3a4",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "bat"
  },
  "ghost": {
    "version": 1,
    "profile": "ghost",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.53,
      1.64,
      0.23
    ],
    "effectCenter": 0.53,
    "downAxis": [
      -0.978423,
      0.206614,
      0
    ],
    "source": "experiments/act1-monsters/model/ghost.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "asset": "topview/assets/characters3d/ghost.glb",
    "downed": {
      "groundOffset": 0.018663,
      "groundOffsets": [
        0.06453,
        0.041121,
        0.031389,
        0.033486,
        0.059049,
        0.078033,
        0.075283,
        0.050034,
        0.010176,
        0.012224,
        0.018663
      ],
      "parts": [
        [
          0.076992,
          -0.018,
          0.426097,
          0.1564
        ],
        [
          -0.097297,
          0.018805,
          0.481301,
          0.1564
        ],
        [
          -0.271587,
          0.055609,
          0.536506,
          0.1564
        ],
        [
          -0.445876,
          0.092414,
          0.591711,
          0.1564
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/ghost.glb",
        "sha256": "d681bd82c2ef907511edaa7c13fa5a6aba5889c8e318c5e1efa106868cf8aee9",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "ghost"
  },
  "shade": {
    "version": 1,
    "profile": "shade",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.92,
      0.17
    ],
    "effectCenter": 0.53,
    "downAxis": [
      1,
      0,
      0
    ],
    "source": "experiments/act1-monsters/model/shade.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/shade.glb",
    "downed": {
      "groundOffset": -0.152897,
      "groundOffsets": [
        -0.020212,
        -0.040887,
        -0.055193,
        -0.066658,
        -0.087056,
        -0.128431,
        -0.140743,
        -0.145475,
        -0.156397,
        -0.160395,
        -0.152897
      ],
      "parts": [
        [
          -0.735186,
          -0.02,
          0.224177,
          0.13
        ],
        [
          -0.531441,
          -0.02,
          0.224177,
          0.13
        ],
        [
          -0.327695,
          -0.02,
          0.224177,
          0.13
        ],
        [
          -0.12395,
          -0.02,
          0.224177,
          0.13
        ],
        [
          0.079795,
          -0.02,
          0.224177,
          0.13
        ],
        [
          0.252791,
          -0.02,
          0.224177,
          0.13
        ],
        [
          0.425786,
          -0.02,
          0.224177,
          0.13
        ],
        [
          0.598782,
          -0.02,
          0.224177,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/shade.glb",
        "sha256": "68f93b268a5dfaf49fc28bc54ad72adb54456a7ada0246e33f5af200be130245",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "shade"
  },
  "possessed": {
    "version": 1,
    "profile": "possessed",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.75,
      0.16
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.827986,
      0.560748,
      0
    ],
    "source": "experiments/act1-monsters/model/possessed.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/possessed.glb",
    "downed": {
      "groundOffset": 0.150314,
      "groundOffsets": [
        -0.017565,
        -0.015731,
        -0.007094,
        0.001795,
        0.001725,
        0.010813,
        0.074013,
        0.117052,
        0.141553,
        0.151381,
        0.150314
      ],
      "parts": [
        [
          -0.093763,
          -0.122358,
          0.3552,
          0.13
        ],
        [
          0.053948,
          -0.022322,
          0.393499,
          0.13
        ],
        [
          0.201659,
          0.077714,
          0.431798,
          0.13
        ],
        [
          0.34937,
          0.177751,
          0.470097,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/possessed.glb",
        "sha256": "d70176697bdd640bcd633dd2813de7ec404a671a1f15eede96d776f006fa12ea",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "possessed"
  },
  "mourner": {
    "version": 1,
    "profile": "mourner",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.92,
      0.2
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.964594,
      0.26374,
      0
    ],
    "source": "experiments/act1-monsters/model/mourner.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/mourner.glb",
    "downed": {
      "groundOffset": 0.193212,
      "groundOffsets": [
        -0.017565,
        -0.017498,
        -0.013957,
        -0.001389,
        0.001709,
        0.001435,
        0.001821,
        0.047075,
        0.102557,
        0.168938,
        0.193212
      ],
      "parts": [
        [
          -0.093763,
          -0.046538,
          0.457919,
          0.136
        ],
        [
          0.088253,
          0.003229,
          0.504259,
          0.136
        ],
        [
          0.270268,
          0.052996,
          0.550598,
          0.136
        ],
        [
          0.452284,
          0.102762,
          0.596937,
          0.136
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/mourner.glb",
        "sha256": "a1603a97241d05ac1f597d9f2591f29e6a613f6441d258def39a763766fdcb23",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "mourner"
  },
  "medium": {
    "version": 1,
    "profile": "medium",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.72,
      0.17
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.950726,
      0.310032,
      0
    ],
    "source": "experiments/act1-monsters/model/medium.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/medium.glb",
    "downed": {
      "groundOffset": 0.073319,
      "groundOffsets": [
        -0.017566,
        -0.018895,
        -0.019291,
        -0.011625,
        0.001696,
        0.001434,
        0.001815,
        0.031101,
        0.065997,
        0.079218,
        0.073319
      ],
      "parts": [
        [
          -0.093763,
          -0.036954,
          0.348094,
          0.13
        ],
        [
          0.088253,
          0.022401,
          0.381275,
          0.13
        ],
        [
          0.270268,
          0.081757,
          0.414456,
          0.13
        ],
        [
          0.452284,
          0.141112,
          0.447637,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/medium.glb",
        "sha256": "b11cf4454f1db9b11eb67e4757b716ee75119fdd63f77be564537ea06a2c15db",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "medium"
  },
  "lantern": {
    "version": 1,
    "profile": "lantern",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.77,
      0.19
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0,
      1,
      0
    ],
    "source": "experiments/act1-monsters/model/lantern.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/lantern.glb",
    "downed": {
      "groundOffset": 0.1528,
      "groundOffsets": [
        0.092209,
        0.09389,
        0.110801,
        0.136454,
        0.163079,
        0.1838,
        0.193475,
        0.191125,
        0.179527,
        0.164378,
        0.1528
      ],
      "parts": [
        [
          -0.000069,
          -0.116211,
          0.230687,
          0.13
        ],
        [
          -0.000069,
          0.081114,
          0.230687,
          0.13
        ],
        [
          -0.000069,
          0.27844,
          0.230687,
          0.13
        ],
        [
          -0.000069,
          0.317173,
          0.230687,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/lantern.glb",
        "sha256": "f5e69ee7ba10a475b400a9127476b3cc90aa4388a4e566c06010e450a3cfad4f",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "lantern"
  },
  "warden": {
    "version": 1,
    "profile": "warden",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.92,
      0.25
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0,
      1,
      0
    ],
    "source": "experiments/act1-monsters/model/warden.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/warden.glb",
    "downed": {
      "groundOffset": 0.354903,
      "groundOffsets": [
        -0.003565,
        0.004404,
        0.043694,
        0.103226,
        0.172324,
        0.239254,
        0.293997,
        0.332173,
        0.352499,
        0.358723,
        0.354903
      ],
      "parts": [
        [
          -0.000117,
          -1.204012,
          0.349129,
          0.17
        ],
        [
          -0.000117,
          -0.94102,
          0.349129,
          0.17
        ],
        [
          -0.000117,
          -0.678028,
          0.349129,
          0.17
        ],
        [
          -0.000117,
          -0.415036,
          0.349129,
          0.17
        ],
        [
          -0.000117,
          -0.152045,
          0.349129,
          0.17
        ],
        [
          -0.000117,
          0.110947,
          0.349129,
          0.17
        ],
        [
          -0.000117,
          0.200507,
          0.349129,
          0.17
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/warden.glb",
        "sha256": "048f5895533d48a48fcec29842ac028404fc78c61b4142b429c3df57ada90648",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "warden"
  },
  "ferry_warden": {
    "version": 1,
    "profile": "ferry_warden",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.92,
      0.38
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0,
      1,
      0
    ],
    "source": "experiments/act1-monsters/model/ferry_warden.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/ferry_warden.glb",
    "downed": {
      "groundOffset": 0.265996,
      "groundOffsets": [
        -0.010228,
        -0.004911,
        0.024486,
        0.070228,
        0.122635,
        0.176976,
        0.22327,
        0.255056,
        0.270302,
        0.272241,
        0.265996
      ],
      "parts": [
        [
          -0.000112,
          -0.983614,
          0.259182,
          0.2584
        ],
        [
          -0.000112,
          -0.62061,
          0.259182,
          0.2584
        ],
        [
          -0.000112,
          -0.257605,
          0.259182,
          0.2584
        ],
        [
          -0.000112,
          0.1054,
          0.259182,
          0.2584
        ],
        [
          -0.000112,
          0.1054,
          0.259182,
          0.2584
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/ferry_warden.glb",
        "sha256": "72514480b7ec66066c401377bae152dd8c9fec5c66302eb7cb81c8c3a0a163d4",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "ferry_warden"
  },
  "pier_warden": {
    "version": 1,
    "profile": "pier_warden",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.92,
      0.4
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0,
      1,
      0
    ],
    "source": "experiments/act1-monsters/model/pier_warden.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/pier_warden.glb",
    "downed": {
      "groundOffset": 0.356343,
      "groundOffsets": [
        -0.00416,
        -0.001027,
        0.030716,
        0.088628,
        0.161035,
        0.231645,
        0.290298,
        0.331133,
        0.353301,
        0.36001,
        0.356343
      ],
      "parts": [
        [
          -0.000117,
          -1.252359,
          0.350569,
          0.26
        ],
        [
          -0.000117,
          -0.911533,
          0.350569,
          0.26
        ],
        [
          -0.000117,
          -0.570706,
          0.350569,
          0.26
        ],
        [
          -0.000117,
          -0.229879,
          0.350569,
          0.26
        ],
        [
          -0.000117,
          0.110947,
          0.350569,
          0.26
        ],
        [
          -0.000117,
          0.11334,
          0.350569,
          0.26
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/pier_warden.glb",
        "sha256": "aa901fa476d6e406224e0981b66581668cc19d888df46a049adeab255230d913",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "pier_warden"
  },
  "empty_bier": {
    "version": 1,
    "profile": "empty_bier",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.92,
      0.43
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0,
      1,
      0
    ],
    "source": "experiments/act1-monsters/model/empty_bier.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/empty_bier.glb",
    "downed": {
      "groundOffset": 0.008218,
      "groundOffsets": [
        -0.151055,
        -0.152043,
        -0.132921,
        -0.090061,
        -0.03429,
        0.008431,
        0.00838,
        0.008325,
        0.008272,
        0.008233,
        0.008218
      ],
      "parts": [
        [
          -0.000071,
          -0.801913,
          0.26,
          0.26
        ],
        [
          -0.000071,
          -0.505478,
          0.26,
          0.26
        ],
        [
          -0.000071,
          -0.209043,
          0.26,
          0.26
        ],
        [
          -0.000071,
          0.087392,
          0.26,
          0.26
        ],
        [
          -0.000071,
          0.376723,
          0.26,
          0.26
        ],
        [
          -0.000071,
          0.666053,
          0.26,
          0.26
        ],
        [
          -0.000071,
          0.955384,
          0.26,
          0.26
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/empty_bier.glb",
        "sha256": "f8dc86ba597c94a6bf45373421f8e8c553e963765a99d35a30eb1397562449f4",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "empty_bier"
  },
  "binding": {
    "version": 1,
    "profile": "fixed",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.27,
      1.77,
      0.29
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0,
      -1,
      0
    ],
    "source": "experiments/act1-monsters/model/binding.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/binding.glb",
    "model": "binding"
  },
  "summon_stalker": {
    "version": 1,
    "profile": "summon:stalker",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.62,
      0.18
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.972171,
      0.234271,
      0
    ],
    "source": "experiments/act1-monsters/model/summon_stalker.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/summon_stalker.glb",
    "downed": {
      "groundOffset": 0.145689,
      "groundOffsets": [
        -0.11161,
        -0.132381,
        -0.109354,
        -0.046928,
        0.031367,
        0.10704,
        0.164683,
        0.19321,
        0.193462,
        0.173577,
        0.145689
      ],
      "parts": [
        [
          -0.093763,
          -0.050358,
          0.404358,
          0.13
        ],
        [
          0.088253,
          -0.006497,
          0.456322,
          0.13
        ],
        [
          0.270268,
          0.037365,
          0.508285,
          0.13
        ],
        [
          0.452284,
          0.081226,
          0.560249,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/summon_stalker.glb",
        "sha256": "a874ef1421043bcdda8a59485a9e0611e539bb90b70b1493f8691395ab7252b8",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "summon_stalker"
  },
  "summon_lantern": {
    "version": 1,
    "profile": "summon:lantern",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.1,
      0.18
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0,
      1,
      0
    ],
    "source": "experiments/act1-monsters/model/summon_lantern.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/summon_lantern.glb",
    "downed": {
      "groundOffset": 0.189825,
      "groundOffsets": [
        0.16233,
        0.163808,
        0.179837,
        0.20358,
        0.226936,
        0.242715,
        0.246539,
        0.238378,
        0.22168,
        0.202833,
        0.189825
      ],
      "parts": [
        [
          -0.000069,
          -0.148101,
          0.267712,
          0.13
        ],
        [
          -0.000069,
          -0.00592,
          0.267712,
          0.13
        ],
        [
          -0.000069,
          0.13626,
          0.267712,
          0.13
        ],
        [
          -0.000069,
          0.27844,
          0.267712,
          0.13
        ],
        [
          -0.000069,
          0.376626,
          0.267712,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/summon_lantern.glb",
        "sha256": "3d5f071cf0628229b0f4be528203a7bae4ab3ccf701fb564291626d14deb4903",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "summon_lantern"
  },
  "summon_charger": {
    "version": 1,
    "profile": "summon:charger",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.72,
      0.21
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.972171,
      0.234271,
      0
    ],
    "source": "experiments/act1-monsters/model/summon_charger.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/summon_charger.glb",
    "downed": {
      "groundOffset": 0.177441,
      "groundOffsets": [
        -0.11161,
        -0.132381,
        -0.109354,
        -0.046928,
        0.031367,
        0.10704,
        0.164683,
        0.19321,
        0.193462,
        0.173577,
        0.177441
      ],
      "parts": [
        [
          -0.093763,
          -0.050358,
          0.43611,
          0.1428
        ],
        [
          0.088253,
          -0.006497,
          0.488074,
          0.1428
        ],
        [
          0.270268,
          0.037365,
          0.540037,
          0.1428
        ],
        [
          0.452284,
          0.081226,
          0.592001,
          0.1428
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/summon_charger.glb",
        "sha256": "fe6a2b47cf0adb8de44bba9f988190d92be2e9d9c7be783a08d7b9089d06fe46",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "summon_charger"
  },
  "summon_warden": {
    "version": 1,
    "profile": "summon:warden",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.7,
      0.2
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.972171,
      0.234271,
      0
    ],
    "source": "experiments/act1-monsters/model/summon_warden.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/summon_warden.glb",
    "downed": {
      "groundOffset": 0.146854,
      "groundOffsets": [
        -0.111578,
        -0.131149,
        -0.108973,
        -0.046719,
        0.031555,
        0.107323,
        0.165944,
        0.194532,
        0.194755,
        0.174799,
        0.146854
      ],
      "parts": [
        [
          -0.093763,
          -0.050358,
          0.405522,
          0.136
        ],
        [
          0.088253,
          -0.006497,
          0.457486,
          0.136
        ],
        [
          0.270268,
          0.037365,
          0.50945,
          0.136
        ],
        [
          0.452284,
          0.081226,
          0.561413,
          0.136
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/summon_warden.glb",
        "sha256": "2e39aea8385f2bceb8f6b86a8c2266e5fdedce8fe7c26e64a485abb05afae860",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "summon_warden"
  },
  "summon_host": {
    "version": 1,
    "profile": "summon:host",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.76,
      0.23
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.972171,
      0.234271,
      0
    ],
    "source": "experiments/act1-monsters/model/summon_host.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/summon_host.glb",
    "downed": {
      "groundOffset": 0.328446,
      "groundOffsets": [
        -0.111578,
        -0.131149,
        -0.108973,
        -0.046719,
        0.031555,
        0.107323,
        0.165944,
        0.251289,
        0.317384,
        0.340363,
        0.328446
      ],
      "parts": [
        [
          -0.093763,
          -0.050358,
          0.587115,
          0.1564
        ],
        [
          0.088253,
          -0.006497,
          0.639078,
          0.1564
        ],
        [
          0.270268,
          0.037365,
          0.691042,
          0.1564
        ],
        [
          0.452284,
          0.081226,
          0.743006,
          0.1564
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/summon_host.glb",
        "sha256": "27fccdce22375f0335acbb6079ebd11e89df394a86802a9249fd9961fea7bfd8",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "summon_host"
  },
  "summon_eater": {
    "version": 1,
    "profile": "summon:eater",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.37,
      0.32
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0,
      1,
      0
    ],
    "source": "experiments/act1-monsters/model/summon_eater.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/summon_eater.glb",
    "downed": {
      "groundOffset": 0.222228,
      "groundOffsets": [
        -0.002776,
        -0.004119,
        0.005217,
        0.021325,
        0.039109,
        0.093488,
        0.143822,
        0.180887,
        0.202818,
        0.218448,
        0.222228
      ],
      "parts": [
        [
          -0.000117,
          -0.833962,
          0.285601,
          0.2176
        ],
        [
          -0.000117,
          -0.592415,
          0.285601,
          0.2176
        ],
        [
          -0.000117,
          -0.350869,
          0.285601,
          0.2176
        ],
        [
          -0.000117,
          -0.109322,
          0.285601,
          0.2176
        ],
        [
          -0.000117,
          0.055412,
          0.285601,
          0.2176
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/summon_eater.glb",
        "sha256": "13c779dab8238613acf3b92c167a57ae59bb663435e91e8a5758e7ca314ba0f4",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "summon_eater"
  },
  "summon_echo": {
    "version": 1,
    "profile": "summon:echo",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.62,
      0.18
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.972171,
      0.234271,
      0
    ],
    "source": "experiments/act1-monsters/model/summon_echo.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/summon_echo.glb",
    "downed": {
      "groundOffset": 0.145689,
      "groundOffsets": [
        -0.11161,
        -0.132381,
        -0.109354,
        -0.046928,
        0.031367,
        0.10704,
        0.164683,
        0.19321,
        0.193462,
        0.173577,
        0.145689
      ],
      "parts": [
        [
          -0.093763,
          -0.050358,
          0.404358,
          0.13
        ],
        [
          0.088253,
          -0.006497,
          0.456322,
          0.13
        ],
        [
          0.270268,
          0.037365,
          0.508285,
          0.13
        ],
        [
          0.452284,
          0.081226,
          0.560249,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/summon_echo.glb",
        "sha256": "61c5f46661a5aa44dea1a9c4b3963d084dd4e982435c560f8008d6bc54ef5892",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "summon_echo"
  },
  "summon_earthbound": {
    "version": 1,
    "profile": "summon:earthbound",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.47,
      0.21
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0,
      1,
      0
    ],
    "source": "experiments/act1-monsters/model/summon_earthbound.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/summon_earthbound.glb",
    "downed": {
      "groundOffset": 0.191436,
      "groundOffsets": [
        -0.003565,
        0.002787,
        0.024401,
        0.054552,
        0.088275,
        0.121082,
        0.148642,
        0.168837,
        0.181979,
        0.189191,
        0.191436
      ],
      "parts": [
        [
          -0.000027,
          -1.002562,
          0.342908,
          0.1428
        ],
        [
          -0.000027,
          -0.805326,
          0.342908,
          0.1428
        ],
        [
          -0.000027,
          -0.60809,
          0.342908,
          0.1428
        ],
        [
          -0.000027,
          -0.410854,
          0.342908,
          0.1428
        ],
        [
          -0.000027,
          -0.213619,
          0.342908,
          0.1428
        ],
        [
          -0.000027,
          -0.016383,
          0.342908,
          0.1428
        ],
        [
          -0.000027,
          0.143892,
          0.342908,
          0.1428
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/summon_earthbound.glb",
        "sha256": "7ec0ccabcff577397d52f1a768c5c15cdaef1d9dccd7e4e87edd1f5130b28d94",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "summon_earthbound"
  },
  "village_woman": {
    "version": 1,
    "profile": "villager",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.6,
      0.17
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.972171,
      0.234271,
      0
    ],
    "source": "experiments/act1-monsters/model/village_woman.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/village_woman.glb",
    "downed": {
      "groundOffset": 0.089304,
      "groundOffsets": [
        -0.017565,
        -0.017173,
        -0.012635,
        0.000192,
        0.00171,
        0.001435,
        0.0118,
        0.054539,
        0.079403,
        0.089875,
        0.089304
      ],
      "parts": [
        [
          -0.093763,
          -0.050358,
          0.348191,
          0.13
        ],
        [
          0.088253,
          -0.006497,
          0.400154,
          0.13
        ],
        [
          0.270268,
          0.037365,
          0.452118,
          0.13
        ],
        [
          0.452284,
          0.081226,
          0.504082,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/village_woman.glb",
        "sha256": "c2a95bf2337e9859d65dbb7a5375a23c0b91457c72340646730626f09b7bd2c2",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "village_woman"
  },
  "village_healer": {
    "version": 1,
    "profile": "medium",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.62,
      0.17
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.972171,
      0.234271,
      0
    ],
    "source": "experiments/act1-monsters/model/village_healer.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/village_healer.glb",
    "downed": {
      "groundOffset": 0.089085,
      "groundOffsets": [
        -0.017565,
        -0.017173,
        -0.012635,
        0.000192,
        0.00171,
        0.001435,
        0.011291,
        0.054131,
        0.079089,
        0.089629,
        0.089085
      ],
      "parts": [
        [
          -0.093763,
          -0.050358,
          0.347972,
          0.13
        ],
        [
          0.088253,
          -0.006497,
          0.399936,
          0.13
        ],
        [
          0.270268,
          0.037365,
          0.451899,
          0.13
        ],
        [
          0.452284,
          0.081226,
          0.503863,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/village_healer.glb",
        "sha256": "9904b76bd98f3664f3b101e413dde75a0ec678eef9c270cea0cad9dcd0b1b334",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "village_healer"
  },
  "baeksan": {
    "version": 1,
    "profile": "porter",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.68,
      0.18
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.972171,
      0.234271,
      0
    ],
    "source": "experiments/act1-monsters/model/baeksan.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/baeksan.glb",
    "downed": {
      "groundOffset": 0.025663,
      "groundOffsets": [
        -0.017565,
        -0.017173,
        -0.012635,
        0.000192,
        0.00171,
        0.001435,
        0.00182,
        0.002105,
        0.002058,
        0.018355,
        0.025663
      ],
      "parts": [
        [
          -0.093763,
          -0.050358,
          0.28455,
          0.13
        ],
        [
          0.088253,
          -0.006497,
          0.336514,
          0.13
        ],
        [
          0.270268,
          0.037365,
          0.388477,
          0.13
        ],
        [
          0.452284,
          0.081226,
          0.440441,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/baeksan.glb",
        "sha256": "e3d20bb3830de4bad94c58168617ca640a6f55395a4183f437f64c22b5b3dd81",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "baeksan"
  },
  "yeonsil": {
    "version": 1,
    "profile": "medium",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.6,
      0.17
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.972171,
      0.234271,
      0
    ],
    "source": "experiments/act1-monsters/model/yeonsil.blend",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/yeonsil.glb",
    "downed": {
      "groundOffset": 0.089304,
      "groundOffsets": [
        -0.017565,
        -0.017173,
        -0.012635,
        0.000192,
        0.00171,
        0.001435,
        0.0118,
        0.054539,
        0.079403,
        0.089875,
        0.089304
      ],
      "parts": [
        [
          -0.093763,
          -0.050358,
          0.348191,
          0.13
        ],
        [
          0.088253,
          -0.006497,
          0.400154,
          0.13
        ],
        [
          0.270268,
          0.037365,
          0.452118,
          0.13
        ],
        [
          0.452284,
          0.081226,
          0.504082,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/yeonsil.glb",
        "sha256": "33a3fdc9462d6911a7fd7df28be44ac14fe751c8824c8279772dd20814dc1934",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "yeonsil"
  },
  "woodcutter": {
    "version": 1,
    "profile": "woodcutter",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.35,
      0.18
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.943952,
      0.330082,
      0
    ],
    "source": "Existing shipped GLB topview/assets/characters3d/woodcutter.glb",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/woodcutter.glb",
    "downed": {
      "groundOffset": 0.059435,
      "groundOffsets": [
        -0.017565,
        -0.014289,
        -0.003629,
        0.001603,
        0.00167,
        0.001435,
        0.033376,
        0.064385,
        0.077495,
        0.074188,
        0.059435
      ],
      "parts": [
        [
          -0.093763,
          0.060152,
          0.339206,
          0.13
        ],
        [
          0.088253,
          0.1238,
          0.363145,
          0.13
        ],
        [
          0.270268,
          0.187447,
          0.387083,
          0.13
        ],
        [
          0.452284,
          0.251094,
          0.411022,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/woodcutter.glb",
        "sha256": "cca4b8cba9fc2c305a8635e4c06f35cd379f121141a2d9a15d82bf291aa4ad12",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "woodcutter"
  },
  "refuge_gate": {
    "version": 1,
    "profile": "fixed",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.4,
      3.26,
      0.4
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0,
      -1,
      0
    ],
    "source": "Existing shipped GLB topview/assets/world3d/act1/refuge_gate.glb",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/world3d/act1/refuge_gate.glb",
    "model": "refuge_gate"
  },
  "field_stretcher": {
    "version": 1,
    "profile": "litter",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      0.81,
      0.46
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0,
      -1,
      0
    ],
    "source": "Existing shipped GLB topview/assets/world3d/act1/field_stretcher.glb",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/world3d/act1/field_stretcher.glb",
    "model": "field_stretcher"
  },
  "binding_wood": {
    "version": 1,
    "profile": "fixed",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.27,
      1.77,
      0.29
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0,
      -1,
      0
    ],
    "source": "Existing shipped GLB topview/assets/world3d/act1/binding_wood.glb",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/world3d/act1/binding_wood.glb",
    "model": "binding_wood"
  },
  "binding_post": {
    "version": 1,
    "profile": "fixed",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.27,
      1.77,
      0.29
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0,
      -1,
      0
    ],
    "source": "Existing shipped GLB topview/assets/world3d/act1/binding_post.glb",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/world3d/act1/binding_post.glb",
    "model": "binding_post"
  },
  "funeral_bier": {
    "version": 1,
    "profile": "funeral_bier",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.85,
      0.43
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0,
      -1,
      0
    ],
    "source": "Existing shipped GLB topview/assets/world3d/act1/funeral-bier.glb",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/world3d/act1/funeral-bier.glb",
    "model": "funeral_bier"
  }
};
