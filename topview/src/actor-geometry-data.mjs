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
      -0.770191,
      -0.637813,
      0
    ],
    "source": "art/characters3d/seolo/release-character-opt.json",
    "sockets": {
      "source": "seolo-launch.mjs authored V3.1",
      "fallback": null
    },
    "hero": true,
    "asset": "topview/assets/characters3d/seolo.glb",
    "downed": {
      "groundOffset": 0.242788,
      "groundOffsets": [
        -0.001809,
        -0.001061,
        -0.000071,
        -0.002121,
        -0.002521,
        -0.003586,
        -0.001615,
        0.003651,
        0.115014,
        0.255616,
        0.242788
      ],
      "parts": [
        [
          0.198086,
          0.176692,
          0.564191,
          0.1632
        ],
        [
          0.037503,
          0.081435,
          0.580662,
          0.1632
        ],
        [
          -0.12308,
          -0.013823,
          0.597133,
          0.1632
        ],
        [
          -0.283663,
          -0.10908,
          0.613605,
          0.1632
        ],
        [
          -0.439901,
          -0.238464,
          0.640172,
          0.1632
        ],
        [
          -0.596139,
          -0.367848,
          0.66674,
          0.1632
        ],
        [
          -0.752377,
          -0.497233,
          0.693308,
          0.1632
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/seolo.glb",
        "sha256": "97bbec5dfba91ddafd6f4443b604c698a00ddce6f749181c40ad4029d5e80495",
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
    "source": "art/characters3d/damheo/release-character-opt.json",
    "sockets": {
      "source": "topview/assets/characters3d/damheo.glb",
      "sha256": "9df457f590f8f5d2c48601989bbf0c338eb38e45d0359804adade2003a8315d2",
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
          0.334255,
          0.945033,
          0.261899
        ],
        "staffFoot": [
          0.3591,
          0.009038,
          0.26045
        ],
        "staffFork": [
          0.404716,
          1.438975,
          0.242365
        ],
        "palm": [
          -0.287536,
          0.795726,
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
          -0.296813,
          0.784728,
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
              -0.305615,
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
              1.205741,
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
              -0.343589,
              1.127189,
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
            -0.228172,
            1.319072,
            0.572497
          ],
          "trace": [
            [
              -0.373381,
              1.387056,
              -0.038526
            ],
            [
              -0.258494,
              1.390509,
              0.35768
            ],
            [
              -0.228172,
              1.319072,
              0.572497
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
            -0.296221,
            0.189317,
            0.454183
          ],
          "trace": [
            [
              -0.228022,
              0.579697,
              0.457647
            ],
            [
              -0.287311,
              0.282847,
              0.400461
            ],
            [
              -0.296221,
              0.189317,
              0.454183
            ],
            [
              -0.264024,
              0.25171,
              0.388993
            ],
            [
              -0.253645,
              0.41815,
              0.27003
            ]
          ]
        },
        "StakeThrow": {
          "clip": "StakeThrow",
          "phase": 0.49,
          "socket": "TotemRelease",
          "origin": [
            -0.234021,
            1.338408,
            0.558369
          ],
          "trace": [
            [
              -0.525699,
              0.923988,
              -0.054259
            ],
            [
              -0.319016,
              1.367615,
              0.355091
            ],
            [
              -0.234021,
              1.338408,
              0.558369
            ],
            [
              -0.24956,
              1.077131,
              0.553737
            ],
            [
              -0.230656,
              0.828972,
              0.282033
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
      "groundOffset": 0.079584,
      "groundOffsets": [
        -0.002942,
        -0.002257,
        0.054693,
        0.175563,
        0.290898,
        0.385264,
        0.226526,
        0.231656,
        0.166393,
        0.07204,
        0.079584
      ],
      "parts": [
        [
          0.128288,
          -0.422707,
          0.171584,
          0.1632
        ],
        [
          -0.008978,
          -0.231007,
          0.20425,
          0.1632
        ],
        [
          -0.146245,
          -0.039307,
          0.236917,
          0.1632
        ],
        [
          -0.283512,
          0.152393,
          0.269584,
          0.1632
        ],
        [
          -0.405689,
          0.318496,
          0.25047,
          0.1632
        ],
        [
          -0.527866,
          0.4846,
          0.231356,
          0.1632
        ],
        [
          -0.650043,
          0.650704,
          0.212242,
          0.1632
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/damheo.glb",
        "sha256": "9df457f590f8f5d2c48601989bbf0c338eb38e45d0359804adade2003a8315d2",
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
    "source": "art/characters3d/hwigyeom/release-character-opt.json",
    "sockets": {
      "source": "topview/assets/characters3d/hwigyeom.glb",
      "sha256": "e776a409db1b86542fae09a400c508861503a58bc15cd8c76cd06864d72654c6",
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
        0.115701,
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
        "sha256": "e776a409db1b86542fae09a400c508861503a58bc15cd8c76cd06864d72654c6",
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
    "source": "art/characters3d/sodan/f03-r6/user-face-20261212.json",
    "sockets": {
      "source": "topview/assets/characters3d/sodan.glb",
      "sha256": "fb70e64fbb9deeaa55aca9170bc342a652e7274e92a6f06f9e68fa7d8e0c9cf0",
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
          0.255048,
          0.700017,
          0.086384
        ],
        "bellClapper": [
          0.247325,
          0.722473,
          0.092608
        ],
        "bellTassel": [
          0.286601,
          0.725642,
          0.07865
        ],
        "dangiLeft": [
          -0.050841,
          1.42358,
          -0.080878
        ],
        "dangiRight": [
          -0.058052,
          1.425051,
          -0.072739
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
          0.108336
        ],
        "paperStow": [
          -0.090011,
          0.926406,
          0.136936
        ]
      },
      "casts": {
        "BellRite": {
          "clip": "BellRite",
          "phase": 0.44,
          "socket": "BellLip",
          "origin": [
            0.290037,
            1.386179,
            0.434989
          ],
          "trace": [
            [
              0.295075,
              1.124882,
              0.340128
            ],
            [
              0.366531,
              1.343206,
              0.433691
            ],
            [
              0.290037,
              1.386179,
              0.434989
            ],
            [
              0.351753,
              1.374105,
              0.442553
            ],
            [
              0.328392,
              1.264249,
              0.401828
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
              0.444547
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
              -0.090453,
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
              0.246714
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
              -0.336169,
              0.641802,
              0.484046
            ],
            [
              -0.35887,
              0.615306,
              0.563638
            ],
            [
              -0.367265,
              0.605117,
              0.593881
            ],
            [
              -0.354166,
              0.620919,
              0.546796
            ],
            [
              -0.32193,
              0.658779,
              0.432662
            ]
          ]
        },
        "Ward": {
          "clip": "Ward",
          "phase": 0.55,
          "socket": "BellLip",
          "origin": [
            -0.017066,
            0.891129,
            0.206427
          ],
          "trace": [
            [
              0.141963,
              0.922473,
              0.279179
            ],
            [
              0.02631,
              0.912252,
              0.232913
            ],
            [
              -0.017066,
              0.891129,
              0.206427
            ],
            [
              0.026598,
              0.911117,
              0.232426
            ],
            [
              0.144537,
              0.908112,
              0.269511
            ]
          ]
        }
      }
    },
    "hero": true,
    "asset": "topview/assets/characters3d/sodan.glb",
    "downed": {
      "groundOffset": 0.06214,
      "groundOffsets": [
        -0.011117,
        -0.010778,
        -0.01037,
        -0.009229,
        -0.009318,
        -0.011031,
        0.087067,
        0.071563,
        0.019099,
        0.056434,
        0.06214
      ],
      "parts": [
        [
          0.23452,
          -0.489868,
          0.201485,
          0.1564
        ],
        [
          0.084246,
          -0.333785,
          0.215037,
          0.1564
        ],
        [
          -0.066028,
          -0.177701,
          0.228589,
          0.1564
        ],
        [
          -0.216302,
          -0.021618,
          0.24214,
          0.1564
        ],
        [
          -0.362221,
          0.129942,
          0.22549,
          0.1564
        ],
        [
          -0.50814,
          0.281502,
          0.20884,
          0.1564
        ],
        [
          -0.654059,
          0.433062,
          0.19219,
          0.1564
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/sodan.glb",
        "sha256": "fb70e64fbb9deeaa55aca9170bc342a652e7274e92a6f06f9e68fa7d8e0c9cf0",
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
      "groundOffset": 0.110267,
      "groundOffsets": [
        -0.000383,
        -0.000383,
        -0.000383,
        -0.000815,
        -0.000448,
        -0.000448,
        -0.000447,
        -0.000447,
        -0.000447,
        -0.000448,
        -0.000447,
        -0.000448,
        -0.000448,
        -0.000448,
        -0.000448,
        -0.000448,
        0.011178,
        0.024838,
        0.040953,
        0.056553,
        0.06998,
        0.081981,
        0.093313,
        0.10474,
        0.113047,
        0.114738,
        0.113365,
        0.111834,
        0.110267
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
        "sha256": "a5e1229ae82d4a79989faecffbf1d7185d8b8319f891791af4645b14b5cffc28",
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
      "groundOffset": 0.065918,
      "groundOffsets": [
        -0.107283,
        -0.107852,
        -0.10151,
        -0.095969,
        -0.09818,
        -0.1098,
        -0.126962,
        -0.142288,
        -0.148157,
        -0.145681,
        -0.136431,
        -0.121642,
        -0.102832,
        -0.081477,
        -0.059218,
        -0.037649,
        -0.017961,
        -0.000984,
        0.012837,
        0.023423,
        0.031087,
        0.038132,
        0.052938,
        0.062324,
        0.065898,
        0.065918,
        0.065918,
        0.065918,
        0.065918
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
        "sha256": "c2c451571a334ad66135e7d999390c31f70ad9d314cdea9ffdb5cdc289075b19",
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
      "groundOffset": 0.250244,
      "groundOffsets": [
        -0.00037,
        -0.00037,
        -0.00037,
        -0.000213,
        0.00075,
        0.00332,
        0.00851,
        0.01319,
        0.01319,
        0.059386,
        0.104874,
        0.145947,
        0.180559,
        0.2091,
        0.230658,
        0.243472,
        0.249521,
        0.250756,
        0.249028,
        0.246198,
        0.244172,
        0.243456,
        0.245132,
        0.250201,
        0.254894,
        0.25533,
        0.253767,
        0.252026,
        0.250244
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
        "sha256": "d7533b3229ba66a1fe762954d708523e3d8d3b485c020edea9477cf7724be8cc",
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
      "groundOffset": 0.034678,
      "groundOffsets": [
        0.000506,
        0.000506,
        0.000506,
        0.000737,
        0.0022,
        0.006115,
        0.013952,
        0.019826,
        0.019826,
        0.019826,
        0.019826,
        0.019826,
        0.019826,
        0.019826,
        0.019826,
        0.019826,
        0.019826,
        0.019826,
        0.019826,
        0.019826,
        0.019826,
        0.019827,
        0.019827,
        0.023215,
        0.036028,
        0.039221,
        0.037825,
        0.03627,
        0.034678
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
        "sha256": "e17d0a344d77db1000b0d1195af890669b6e5cd922f1a6b089a7e4b654ae6b47",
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
      "groundOffset": 0.019996,
      "groundOffsets": [
        -0.17576,
        -0.084343,
        -0.000156,
        0.007785,
        -0.038187,
        -0.100851,
        -0.130577,
        -0.135274,
        -0.137545,
        -0.145277,
        -0.156574,
        -0.1707,
        -0.169707,
        -0.153738,
        -0.135835,
        -0.116878,
        -0.097724,
        -0.079162,
        -0.061875,
        -0.046413,
        -0.031074,
        -0.015254,
        -0.003445,
        0.013313,
        0.019958,
        0.019996,
        0.019996,
        0.019996,
        0.019996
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
        "sha256": "e138f34ea0928bd49ed175c2c94944223ebcf8fb471296139b4b23b8f109c363",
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
      "groundOffset": -0.095205,
      "groundOffsets": [
        -0.156961,
        -0.144933,
        -0.134892,
        -0.127238,
        -0.12213,
        -0.119523,
        -0.116071,
        -0.108035,
        -0.0962,
        -0.082139,
        -0.067774,
        -0.054889,
        -0.04473,
        -0.037818,
        -0.034048,
        -0.03301,
        -0.026704,
        -0.015019,
        -0.009349,
        -0.01055,
        -0.019143,
        -0.028414,
        -0.041549,
        -0.060278,
        -0.082379,
        -0.097186,
        -0.087479,
        -0.090573,
        -0.095205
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
        "sha256": "af3b7214b49b019771c5de76a9eadea9f2a105311e48cc174656895de87b6d04",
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
      "groundOffset": -0.093758,
      "groundOffsets": [
        -0.083531,
        -0.091912,
        -0.100529,
        -0.108922,
        -0.116881,
        -0.124425,
        -0.131769,
        -0.137457,
        -0.136486,
        -0.136004,
        -0.13688,
        -0.139952,
        -0.145947,
        -0.155402,
        -0.166573,
        -0.157221,
        -0.150607,
        -0.148348,
        -0.147704,
        -0.141229,
        -0.134456,
        -0.12589,
        -0.115483,
        -0.10255,
        -0.09365,
        -0.088544,
        -0.087003,
        -0.088835,
        -0.093758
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
        "sha256": "cd1f3d213051a4a8e6d9d1e677372c4efb0d5122455fd126c0fec8f6d0769756",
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
    "source": "tools/character-pipeline/act1_hostiles.py",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/possessed.glb",
    "downed": {
      "groundOffset": -0.005847,
      "groundOffsets": [
        0,
        0,
        0,
        0,
        0,
        0,
        -0.001038,
        -0.005206,
        -0.005618,
        -0.005815,
        -0.005847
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
        "sha256": "47113ae32dd2513da5ce99affaa88007ecaa84d02208148d562c5be75410434b",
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
    "source": "tools/character-pipeline/act1_hostiles.py",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/mourner.glb",
    "downed": {
      "groundOffset": 0,
      "groundOffsets": [
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0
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
        "sha256": "67175896dfdb20b8b8144aad689b33a18a1e238a8199330e34618bad84687124",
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
    "source": "tools/character-pipeline/act1_hostiles.py",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/medium.glb",
    "downed": {
      "groundOffset": -0.002265,
      "groundOffsets": [
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        -0.001819,
        -0.00219,
        -0.002265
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
        "sha256": "6c02e0d39e2fc6740b3ffda60cc5bc7d74f3022c6f539c1a19710228795ce534",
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
      "groundOffset": -0.395468,
      "groundOffsets": [
        -0.111572,
        -0.129084,
        -0.146926,
        -0.162405,
        -0.170746,
        -0.171383,
        -0.165029,
        -0.153473,
        -0.139334,
        -0.125646,
        -0.115357,
        -0.110877,
        -0.113771,
        -0.124654,
        -0.143267,
        -0.16852,
        -0.197179,
        -0.229932,
        -0.264604,
        -0.298943,
        -0.330805,
        -0.358314,
        -0.379968,
        -0.394663,
        -0.395506,
        -0.395468,
        -0.395468,
        -0.395468,
        -0.395468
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
        "sha256": "2b712681ea1fcde41770d7605d70730785cf60b4ad67558bbb422fecf2292ee2",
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
      "groundOffset": 0.130105,
      "groundOffsets": [
        0.021332,
        0.019882,
        0.018483,
        0.017566,
        0.019908,
        0.025923,
        0.037031,
        0.057149,
        0.084478,
        0.112357,
        0.139163,
        0.16338,
        0.183703,
        0.199127,
        0.209023,
        0.213175,
        0.211801,
        0.205526,
        0.19533,
        0.182475,
        0.168404,
        0.154644,
        0.149134,
        0.152029,
        0.150236,
        0.1402,
        0.129994,
        0.130105,
        0.130105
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
        "sha256": "0580a4d9597842c9151fcf3a4f7e0eebfbc67a6830c4d45e658159ac3aa938a1",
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
      "groundOffset": 0.153341,
      "groundOffsets": [
        0.025172,
        0.025172,
        0.025172,
        0.025172,
        0.025172,
        0.025172,
        0.025199,
        0.027328,
        0.031604,
        0.0712,
        0.118103,
        0.165106,
        0.206308,
        0.23679,
        0.253374,
        0.255154,
        0.243631,
        0.222412,
        0.196573,
        0.171838,
        0.153757,
        0.153341,
        0.151099,
        0.158217,
        0.159555,
        0.153525,
        0.15128,
        0.153341,
        0.153341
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
        "sha256": "a650e5b802f8a5d3f044d9295883bb68024ac8ceee67795dd868828209f732a1",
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
      "groundOffset": 0.17731,
      "groundOffsets": [
        0.020953,
        0.024987,
        0.028757,
        0.033258,
        0.040747,
        0.051364,
        0.066923,
        0.091993,
        0.121262,
        0.150963,
        0.179468,
        0.20524,
        0.227644,
        0.245587,
        0.25719,
        0.261943,
        0.259865,
        0.251534,
        0.238048,
        0.220924,
        0.201953,
        0.183037,
        0.16728,
        0.157231,
        0.17543,
        0.17731,
        0.17731,
        0.17731,
        0.17731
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
        "sha256": "c3dc66a1ec77aef3772e8db4c20a4563315317570d569472382062159059d692",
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
      "groundOffset": 0.153413,
      "groundOffsets": [
        -0.0228,
        -0.026901,
        -0.030805,
        -0.031472,
        -0.022633,
        -0.005328,
        0.018736,
        0.047579,
        0.079045,
        0.110911,
        0.140996,
        0.16729,
        0.188081,
        0.202072,
        0.208485,
        0.207128,
        0.198426,
        0.183388,
        0.163532,
        0.142223,
        0.130343,
        0.117965,
        0.123419,
        0.128128,
        0.128111,
        0.13496,
        0.1518,
        0.153413,
        0.153413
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
        "sha256": "9b1861c67a864daa5c2b941fc0da1e0c65548ff89e0e21c7a2a4eb6f6c6ccf15",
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
      "groundOffset": -0.003946,
      "groundOffsets": [
        -0.077391,
        -0.086304,
        -0.088065,
        -0.083109,
        -0.071505,
        -0.053391,
        -0.029082,
        0.000784,
        0.035085,
        0.072119,
        0.109571,
        0.144626,
        0.174206,
        0.195327,
        0.2055,
        0.203119,
        0.187725,
        0.1601,
        0.122162,
        0.076688,
        0.06215,
        0.048734,
        0.032957,
        0.017768,
        0.005706,
        -0.005879,
        0.001658,
        0.002169,
        -0.003946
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
        "sha256": "edfe129c0a461a5cd6f4536018429e257f87a31e7dfb7dc980469d1aa7558687",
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
      "groundOffset": -0.420729,
      "groundOffsets": [
        -0.089626,
        -0.107386,
        -0.124504,
        -0.136422,
        -0.141377,
        -0.139309,
        -0.131372,
        -0.119693,
        -0.107083,
        -0.096596,
        -0.091039,
        -0.092523,
        -0.101864,
        -0.119332,
        -0.145875,
        -0.177619,
        -0.213836,
        -0.25282,
        -0.292586,
        -0.331153,
        -0.366609,
        -0.397225,
        -0.421511,
        -0.422709,
        -0.420876,
        -0.420729,
        -0.420729,
        -0.420729,
        -0.420729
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
        "sha256": "06e58e76917aae240bff50fd6a72af3e74aaa1d6932c03d96144d2a50f1b5972",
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
      "groundOffset": -0.037587,
      "groundOffsets": [
        -0.077391,
        -0.085795,
        -0.086077,
        -0.078753,
        -0.063984,
        -0.042019,
        -0.013317,
        0.021309,
        0.060527,
        0.102396,
        0.144351,
        0.183325,
        0.216014,
        0.239247,
        0.250415,
        0.24786,
        0.23115,
        0.201172,
        0.160011,
        0.110657,
        0.064305,
        0.033641,
        0.010575,
        -0.011587,
        -0.03113,
        -0.028608,
        -0.028324,
        -0.031488,
        -0.037587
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
        "sha256": "b008da40d7a6fac16b6d6829a9ce410726fdc70faa80cd297872fa34ce18f6d7",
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
      "groundOffset": -0.037749,
      "groundOffsets": [
        -0.151391,
        -0.159976,
        -0.160776,
        -0.154243,
        -0.140464,
        -0.119607,
        -0.092033,
        -0.058444,
        -0.020029,
        0.021443,
        0.063608,
        0.103616,
        0.138375,
        0.164883,
        0.180633,
        0.183967,
        0.174342,
        0.152419,
        0.119967,
        0.079601,
        0.047091,
        0.028924,
        0.01186,
        -0.005258,
        -0.020831,
        -0.028183,
        -0.028541,
        -0.031664,
        -0.037749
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
        "sha256": "296d222ec3e4031b4b4a514c1f28208d19fca853de791f552a320c86b2444d83",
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
      "groundOffset": 0.015575,
      "groundOffsets": [
        -0.077391,
        -0.08657,
        -0.089101,
        -0.085379,
        -0.075425,
        -0.059317,
        -0.037297,
        -0.009913,
        0.021827,
        0.057544,
        0.099183,
        0.137884,
        0.171678,
        0.19884,
        0.218023,
        0.228361,
        0.229526,
        0.221743,
        0.205751,
        0.18272,
        0.158702,
        0.144885,
        0.126801,
        0.106082,
        0.084328,
        0.063049,
        0.043631,
        0.027324,
        0.015575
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
        "sha256": "d34247f1dd7628d7a2fa959a191591ed3a64841aa9422e19bd3216cf5e765174",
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
      "groundOffset": 0.252688,
      "groundOffsets": [
        0.011533,
        0.011533,
        0.011533,
        0.009559,
        0.007688,
        0.004134,
        -0.001458,
        -0.009507,
        -0.013843,
        -0.013712,
        0.026419,
        0.067893,
        0.109125,
        0.146786,
        0.179629,
        0.20678,
        0.227798,
        0.242699,
        0.251937,
        0.256346,
        0.257045,
        0.255326,
        0.252521,
        0.250657,
        0.25251,
        0.252688,
        0.252688,
        0.252688,
        0.252688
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
        "sha256": "be10fa1f20f1926871364ea1908db1c7971970cb8c3ed2bbf69e4f05e11b82b6",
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
      "groundOffset": -0.003946,
      "groundOffsets": [
        -0.077391,
        -0.086534,
        -0.088961,
        -0.085072,
        -0.074895,
        -0.058517,
        -0.036187,
        -0.008467,
        0.023619,
        0.058473,
        0.093896,
        0.127184,
        0.155363,
        0.175531,
        0.185257,
        0.182955,
        0.168153,
        0.141589,
        0.124343,
        0.112597,
        0.094448,
        0.071539,
        0.045593,
        0.018308,
        -0.008715,
        -0.005879,
        0.001658,
        0.002169,
        -0.003946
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
        "sha256": "aa07d7cb483e1504e50f705c4e6d027091b5463d2d2c929b118883d368b1800a",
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
      "groundOffset": 0.233284,
      "groundOffsets": [
        -0.001316,
        -0.001316,
        -0.001316,
        -0.0007,
        0.008845,
        0.026382,
        0.058615,
        0.097898,
        0.140875,
        0.184988,
        0.227637,
        0.266334,
        0.298886,
        0.323575,
        0.339306,
        0.345701,
        0.343128,
        0.332654,
        0.315941,
        0.295085,
        0.272443,
        0.250452,
        0.231463,
        0.217603,
        0.231996,
        0.233284,
        0.233284,
        0.233284,
        0.233284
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
        "sha256": "a2c96f1f24d9b646b0f57528e67f85e9689bd2ca0069c2e177623defb726ecf6",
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
    "source": "tools/character-pipeline/act1_npc.py",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/village_woman.glb",
    "downed": {
      "groundOffset": 0,
      "groundOffsets": [
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0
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
        "sha256": "13f1862a2310964bf6bd94b7dd86368f1c1d216010bc20e11415da5cfebff208",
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
    "source": "tools/character-pipeline/act1_npc.py",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/village_healer.glb",
    "downed": {
      "groundOffset": 0,
      "groundOffsets": [
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0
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
        "sha256": "f9998b146781079b96908e30aa08ae8f60c5ea1405b31dbaeddcb964f1e780f0",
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
    "source": "tools/character-pipeline/act1_npc.py",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/baeksan.glb",
    "downed": {
      "groundOffset": 0,
      "groundOffsets": [
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0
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
        "sha256": "f90ae4c0a556776c84d75a5ee531726893b50c82689b0789d37cde2ecbeb8d88",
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
    "source": "tools/character-pipeline/act1_npc.py",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/yeonsil.glb",
    "downed": {
      "groundOffset": 0,
      "groundOffsets": [
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0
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
        "sha256": "9cac28893228c72eb55109aa1a6ec8491e93b2be204d729c58a7e412018b8f2c",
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
    "source": "tools/character-pipeline/act1_npc.py",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/woodcutter.glb",
    "downed": {
      "groundOffset": 0,
      "groundOffsets": [
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0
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
        "sha256": "9e53fd51392e28410bbfd31f496a8f326aa1046cb25a6656dbc36628b3b2792c",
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
  },
  "jumo": {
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
    "source": "tools/character-pipeline/act1_npc.py",
    "asset": "topview/assets/characters3d/jumo.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "jumo"
  },
  "bokman": {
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
    "source": "tools/character-pipeline/act1_npc.py",
    "downed": {
      "groundOffset": 0,
      "groundOffsets": [
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0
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
        "asset": "topview/assets/characters3d/bokman.glb",
        "sha256": "83c6c85d035132fc9a174ee9016f4d70cbbf597c5faad8798fa217b77a08015c",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "asset": "topview/assets/characters3d/bokman.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "bokman"
  },
  "nowi": {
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
    "source": "tools/character-pipeline/act1_npc.py",
    "downed": {
      "groundOffset": 0,
      "groundOffsets": [
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0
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
        "asset": "topview/assets/characters3d/nowi.glb",
        "sha256": "8aa7a2b6656f238bfad8de36d9d1b0c2ac1f3e3d51861ff930f68e85add38f04",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "asset": "topview/assets/characters3d/nowi.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "nowi"
  },
  "deoksu": {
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
    "source": "tools/character-pipeline/act1_npc.py",
    "downed": {
      "groundOffset": 0,
      "groundOffsets": [
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0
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
        "asset": "topview/assets/characters3d/deoksu.glb",
        "sha256": "0c86bf30ada814da100633880096f399b6acd0c23375f18ce5f0bd278392eea8",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "asset": "topview/assets/characters3d/deoksu.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "deoksu"
  },
  "chilbok": {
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
    "source": "tools/character-pipeline/act1_npc.py",
    "downed": {
      "groundOffset": 0,
      "groundOffsets": [
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0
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
        "asset": "topview/assets/characters3d/chilbok.glb",
        "sha256": "61bce60ddb87656500517e8e1ae832ac5ae308b0a1f372f082a96e23f9fc0522",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "asset": "topview/assets/characters3d/chilbok.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "chilbok"
  }
};
