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
    "source": "art/characters3d/seolo/release-field-fit.json",
    "sockets": {
      "source": "seolo-launch.mjs authored V3.1",
      "fallback": null
    },
    "hero": true,
    "asset": "topview/assets/characters3d/seolo.glb",
    "downed": {
      "groundOffset": 0.151919,
      "groundOffsets": [
        -0.002057,
        -0.001407,
        -0.000015,
        -0.00377,
        -0.016503,
        -0.020984,
        -0.024361,
        -0.011827,
        0.071394,
        0.155605,
        0.151919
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
        "sha256": "c7eab761d2b5edbfd6597f7a43ee5749ddc3acc1213b40472ee17b36432761f7",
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
    "source": "art/characters3d/damheo/release-coat-drape.json",
    "sockets": {
      "source": "topview/assets/characters3d/damheo.glb",
      "sha256": "17e1e48e6791cfe9f59bb48278b01b4bc6e52835041ab9fccff7698ee318b2e9",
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
            -0.288778,
            0.84009,
            0.14077
          ],
          "trace": [
            [
              -0.288802,
              0.841618,
              0.141556
            ],
            [
              -0.286811,
              0.840941,
              0.141508
            ],
            [
              -0.288778,
              0.84009,
              0.14077
            ],
            [
              -0.326106,
              0.723284,
              0.036845
            ],
            [
              -0.308237,
              0.677955,
              -0.117525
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
      "groundOffset": 0.041478,
      "groundOffsets": [
        -0.002757,
        0.003749,
        0.061932,
        0.174856,
        0.279858,
        0.32983,
        0.305799,
        0.22727,
        0.159458,
        0.048647,
        0.041478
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
        "sha256": "17e1e48e6791cfe9f59bb48278b01b4bc6e52835041ab9fccff7698ee318b2e9",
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
    "source": "art/characters3d/hwigyeom/release-coat-drape.json",
    "sockets": {
      "source": "topview/assets/characters3d/hwigyeom.glb",
      "sha256": "5ec4f0ed18580eaa64e1908f2286bbb62a1ce0c1cf4601914c43bc8d2d5b8498",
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
        },
        "DownSlash": {
          "phase": 0.36,
          "rest": 0.43,
          "leave": 0.6
        },
        "Thrust": {
          "phase": 0.36,
          "rest": 0.44,
          "leave": 0.6
        },
        "Combo": {
          "phase": 0.698,
          "strokes": [
            0.151,
            0.377,
            0.698
          ]
        },
        "Sweep": {
          "phase": 0.3,
          "rest": 0.44,
          "leave": 0.6,
          "trace": [
            [
              0.958105,
              1.366156,
              0.323673
            ],
            [
              0.857095,
              1.319351,
              0.743601
            ],
            [
              0.470976,
              1.250174,
              1.245368
            ],
            [
              0.006612,
              1.189255,
              1.45024
            ],
            [
              -0.407754,
              1.156379,
              1.426145
            ],
            [
              -0.854631,
              1.140854,
              1.21485
            ],
            [
              -1.149048,
              1.139738,
              0.940285
            ],
            [
              -1.293057,
              1.140367,
              0.706028
            ],
            [
              -1.37764,
              1.152048,
              0.411803
            ]
          ]
        }
      }
    },
    "hero": true,
    "asset": "topview/assets/characters3d/hwigyeom.glb",
    "downed": {
      "groundOffset": 0.10781,
      "groundOffsets": [
        -0.019852,
        -0.019046,
        -0.01937,
        -0.025965,
        -0.050295,
        -0.065801,
        0.001028,
        0.027745,
        0.103512,
        0.101495,
        0.10781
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
        "sha256": "5ec4f0ed18580eaa64e1908f2286bbb62a1ce0c1cf4601914c43bc8d2d5b8498",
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
      "sha256": "de11a3f1b0c854b03584ad43c8d0ba44782eb3ee4f45cb38764b23a48dcfe3d9",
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
            -0.084661,
            1.31105,
            0.380162
          ],
          "trace": [
            [
              -0.084728,
              1.311532,
              0.37935
            ],
            [
              -0.084732,
              1.311538,
              0.379235
            ],
            [
              -0.084661,
              1.31105,
              0.380162
            ],
            [
              -0.057588,
              1.198326,
              0.547108
            ],
            [
              -0.063625,
              1.136289,
              0.576074
            ]
          ]
        },
        "Summon": {
          "clip": "Summon",
          "phase": 0.57,
          "socket": "SpiritPalm",
          "origin": [
            -0.212701,
            1.292205,
            0.55341
          ],
          "trace": [
            [
              -0.213067,
              1.292532,
              0.553351
            ],
            [
              -0.213074,
              1.292541,
              0.553226
            ],
            [
              -0.212701,
              1.292205,
              0.55341
            ],
            [
              -0.12666,
              1.206335,
              0.608808
            ],
            [
              -0.119098,
              1.159525,
              0.604303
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
      "groundOffset": -0.047186,
      "groundOffsets": [
        -0.015641,
        -0.015306,
        -0.015112,
        -0.016043,
        -0.015514,
        -0.02599,
        -0.054606,
        -0.034678,
        -0.037229,
        -0.043276,
        -0.047186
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
        "sha256": "de11a3f1b0c854b03584ad43c8d0ba44782eb3ee4f45cb38764b23a48dcfe3d9",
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
      "groundOffset": 0.180478,
      "groundOffsets": [
        -0.00038,
        -0.00038,
        -0.00038,
        -0.000818,
        -0.00045,
        -0.00045,
        -0.00045,
        -0.00045,
        -0.00045,
        -0.00045,
        -0.00045,
        -0.00045,
        -0.00045,
        0.012008,
        0.025449,
        0.030216,
        0.047663,
        0.072931,
        0.094804,
        0.11371,
        0.130253,
        0.145171,
        0.159295,
        0.17351,
        0.183843,
        0.185964,
        0.18428,
        0.182401,
        0.180478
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
        "sha256": "b63032a4ed1deb74f868e50c035b84d421d05625f8481f30ec68ce88112ea1c2",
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
      "groundOffset": 0.010263,
      "groundOffsets": [
        -0.058655,
        -0.058958,
        -0.053094,
        -0.049805,
        -0.058195,
        -0.083445,
        -0.121187,
        -0.154722,
        -0.177407,
        -0.198239,
        -0.218125,
        -0.211404,
        -0.199227,
        -0.183005,
        -0.163726,
        -0.142382,
        -0.119909,
        -0.097131,
        -0.074724,
        -0.053197,
        -0.032909,
        -0.015036,
        -0.001597,
        0.006971,
        0.010244,
        0.010263,
        0.010263,
        0.010263,
        0.010263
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
        "sha256": "e3da367e7e2c498208b644161ee5c60764d7106fccb8d8c8d89a4c5a7502f9f3",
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
      "groundOffset": 0.275598,
      "groundOffsets": [
        0.001612,
        0.001612,
        0.001612,
        0.001768,
        0.002732,
        0.005302,
        0.010492,
        0.020189,
        0.070829,
        0.120768,
        0.167638,
        0.20922,
        0.243509,
        0.268312,
        0.28234,
        0.288757,
        0.292306,
        0.290863,
        0.286457,
        0.280931,
        0.275887,
        0.272687,
        0.272498,
        0.276386,
        0.280446,
        0.280684,
        0.279122,
        0.27738,
        0.275598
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
        "sha256": "38a4ec11f053dfc52d8e0af65f1f27b674213791d23db68f365cd29d0a120117",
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
      "groundOffset": 0.07383,
      "groundOffsets": [
        0.001132,
        0.001132,
        0.001132,
        0.001363,
        0.002826,
        0.006741,
        0.014578,
        0.020452,
        0.020452,
        0.020452,
        0.020452,
        0.020452,
        0.020452,
        0.020452,
        0.020452,
        0.020452,
        0.020452,
        0.020452,
        0.020452,
        0.020452,
        0.020452,
        0.030764,
        0.046561,
        0.063026,
        0.075254,
        0.078185,
        0.076848,
        0.075356,
        0.07383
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
        "sha256": "2fcf0d8c2597264a27c44ab8c6b368e5cbd54e97fbab09bb51181fdd948640cb",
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
      "groundOffset": 0.022054,
      "groundOffsets": [
        -0.17134,
        -0.060383,
        0.028459,
        0.038618,
        -0.010521,
        -0.081419,
        -0.136039,
        -0.163732,
        -0.183682,
        -0.198498,
        -0.207769,
        -0.208599,
        -0.196646,
        -0.180499,
        -0.154997,
        -0.12743,
        -0.099283,
        -0.072028,
        -0.047036,
        -0.025511,
        -0.008449,
        0.004255,
        0.013729,
        0.019748,
        0.022041,
        0.022054,
        0.022054,
        0.022054,
        0.022054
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
        "sha256": "027c1fd079bb314651a4976c3ece907001067023acb2e909675697d141ff9c7e",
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
      "groundOffset": -0.100473,
      "groundOffsets": [
        -0.002143,
        -0.004404,
        -0.015034,
        -0.045268,
        -0.062574,
        -0.074268,
        -0.064421,
        -0.098181,
        -0.112921,
        -0.101911,
        -0.100473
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
        "sha256": "3eb5b55edf82ceb9accc0b8bb89aa3c96d11ac9eb5d476a51ab2909e8075e26b",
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
      "groundOffset": -0.118835,
      "groundOffsets": [
        0,
        -0.001022,
        -0.005832,
        -0.017246,
        -0.014409,
        -0.01616,
        -0.188695,
        -0.232319,
        -0.173051,
        -0.123689,
        -0.118835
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
        "sha256": "4918258d6baee5c306cc84f87b10a75aded2428734df0f382c6b3ab4f3196db0",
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
      "groundOffset": -0.202507,
      "groundOffsets": [
        0,
        -0.00094,
        -0.005364,
        -0.015862,
        -0.014221,
        -0.014863,
        -0.013972,
        -0.054462,
        -0.10775,
        -0.186192,
        -0.202507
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
        "sha256": "277be4331aa5ab674c2b59ab5c363646555fc3b197c35b02a58f717277a5d7cc",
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
      -0.972171,
      0.234271,
      0
    ],
    "source": "tools/rebirth/folk/cast.py",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/village_woman.glb",
    "downed": {
      "groundOffset": -0.085504,
      "groundOffsets": [
        -0.009872,
        -0.006528,
        -0.003594,
        -0.023953,
        -0.037344,
        -0.043671,
        -0.040595,
        -0.066729,
        -0.060044,
        -0.076399,
        -0.085504
      ],
      "parts": [
        [
          0.093763,
          -0.050358,
          0.348191,
          0.13
        ],
        [
          -0.088253,
          -0.006497,
          0.400154,
          0.13
        ],
        [
          -0.270268,
          0.037365,
          0.452118,
          0.13
        ],
        [
          -0.452284,
          0.081226,
          0.504082,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/village_woman.glb",
        "sha256": "130bf6255f55a7c8a9adc152d0fe03be83fc7d04f9d545767b6385e6bc77b9e3",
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
    "source": "tools/rebirth/folk/cast.py",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/village_healer.glb",
    "downed": {
      "groundOffset": -0.09628,
      "groundOffsets": [
        -0.009965,
        -0.006998,
        -0.004399,
        -0.025467,
        -0.036428,
        -0.042657,
        -0.039954,
        -0.067451,
        -0.060778,
        -0.088344,
        -0.09628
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
        "sha256": "09e9c5477fc185e24ac5ca9526240f84a2fc098c8a615e9b3d3bc7c2bf6c1ad1",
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
    "source": "tools/rebirth/folk/cast.py",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/baeksan.glb",
    "downed": {
      "groundOffset": -0.090342,
      "groundOffsets": [
        -0.011961,
        -0.012362,
        -0.017076,
        -0.023537,
        -0.03051,
        -0.034217,
        -0.026179,
        -0.024469,
        -0.057593,
        -0.085294,
        -0.090342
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
        "sha256": "8dc36984f7cf4f96b9c63e55ab070bc961618321887ad2733638900362f04881",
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
    "source": "tools/rebirth/folk/cast.py",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/yeonsil.glb",
    "downed": {
      "groundOffset": -0.076468,
      "groundOffsets": [
        -0.009561,
        -0.006496,
        -0.00426,
        -0.022869,
        -0.036808,
        -0.043208,
        -0.040187,
        -0.061089,
        -0.058163,
        -0.067844,
        -0.076468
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
        "sha256": "6b70a39f77ffb87b93018386879666a0b6323fc32c6d096057682cd5dc640f74",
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
    "source": "tools/rebirth/folk/cast.py",
    "sockets": {
      "source": "existing HPX aim/strike origin",
      "fallback": "Dedicated authored weapon socket is pending character production. Use the existing deterministic proxy origin."
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/woodcutter.glb",
    "downed": {
      "groundOffset": -0.018521,
      "groundOffsets": [
        -0.011963,
        -0.012744,
        -0.017029,
        -0.023905,
        -0.030736,
        -0.034791,
        -0.022568,
        0.001895,
        -0.034006,
        -0.015427,
        -0.018521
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
        "sha256": "76b814c4a2ca9f984e4afd5fb9c355bddfb41f86534374ca67d08fba4a185e09",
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
    "source": "tools/rebirth/folk/cast.py",
    "downed": {
      "groundOffset": -0.016377,
      "groundOffsets": [
        -0.011961,
        -0.012352,
        -0.017013,
        -0.023217,
        -0.029052,
        -0.034195,
        -0.024372,
        -0.001367,
        -0.002192,
        -0.01306,
        -0.016377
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
        "sha256": "76d385a7d4ac7a33a58f39ca0330a0d6d219b2ed7c93bf8255bbe705ac645096",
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
    "source": "tools/rebirth/folk/cast.py",
    "downed": {
      "groundOffset": -0.029766,
      "groundOffsets": [
        -0.011961,
        -0.01239,
        -0.017239,
        -0.024611,
        -0.032208,
        -0.035803,
        -0.026909,
        -0.006529,
        -0.009731,
        -0.025735,
        -0.029766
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
        "sha256": "865248c586eab94f40ff3a3c52bed9947a7ec5a7e4ffb726d6e478ad9e77b6f0",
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
    "source": "tools/rebirth/folk/cast.py",
    "downed": {
      "groundOffset": -0.082098,
      "groundOffsets": [
        -0.011961,
        -0.012368,
        -0.017118,
        -0.023678,
        -0.030785,
        -0.035008,
        -0.027355,
        -0.027288,
        -0.057201,
        -0.07836,
        -0.082098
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
        "sha256": "f955b1dbef0e3a379123c76112dce86320e1f2db62b2ee4431a59f04b701775d",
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
    "source": "tools/rebirth/folk/cast.py",
    "downed": {
      "groundOffset": -0.087075,
      "groundOffsets": [
        -0.011963,
        -0.012776,
        -0.017364,
        -0.024069,
        -0.032207,
        -0.036914,
        -0.029736,
        -0.034218,
        -0.066953,
        -0.083122,
        -0.087075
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
        "sha256": "5efc921331b8aad5ad45f2a5a563b72f5c3702a1a33cd6c06ec80576f1c4a85c",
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
  },
  "npc_resident11": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.943952,
      0.330082,
      0
    ],
    "downed": {
      "groundOffset": -0.069299,
      "groundOffsets": [
        -0.011962,
        -0.012781,
        -0.017721,
        -0.025064,
        -0.035277,
        -0.040568,
        -0.034314,
        -0.024887,
        -0.042414,
        -0.065124,
        -0.069299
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
        "asset": "topview/assets/characters3d/npc_resident11.glb",
        "sha256": "20fced8f064a2c191fcc4b68c0f6a9db4d1a6ea28cad651aaab0bdf0c765c220",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "woodcutter",
    "envelope": [
      0.04,
      1.67,
      0.17
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_resident11.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_resident11"
  },
  "npc_seokgong": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.943952,
      0.330082,
      0
    ],
    "downed": {
      "groundOffset": -0.078946,
      "groundOffsets": [
        -0.011963,
        -0.012816,
        -0.018179,
        -0.025659,
        -0.036198,
        -0.043014,
        -0.037254,
        -0.034252,
        -0.054864,
        -0.075277,
        -0.078946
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
        "asset": "topview/assets/characters3d/npc_seokgong.glb",
        "sha256": "e231fc232ddbcb76aa9868327dfc3bfaee879d14daff501fcc1a6f95da5ad437",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "woodcutter",
    "envelope": [
      0.04,
      1.64,
      0.17
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_seokgong.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_seokgong"
  },
  "npc_gilchan": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.943952,
      0.330082,
      0
    ],
    "downed": {
      "groundOffset": -0.094844,
      "groundOffsets": [
        -0.011964,
        -0.013197,
        -0.018,
        -0.025044,
        -0.034,
        -0.040778,
        -0.032014,
        -0.040681,
        -0.076221,
        -0.090591,
        -0.094844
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
        "asset": "topview/assets/characters3d/npc_gilchan.glb",
        "sha256": "7f70259d33d23618682d355d37fe1729d1078b2870657363f06522ba4ce8cf67",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "woodcutter",
    "envelope": [
      0.04,
      1.7,
      0.17
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_gilchan.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_gilchan"
  },
  "npc_okbun": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.972171,
      0.234271,
      0
    ],
    "downed": {
      "groundOffset": -0.101116,
      "groundOffsets": [
        -0.011963,
        -0.012881,
        -0.018406,
        -0.027723,
        -0.040552,
        -0.048421,
        -0.046579,
        -0.047198,
        -0.077501,
        -0.097521,
        -0.101116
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
        "asset": "topview/assets/characters3d/npc_okbun.glb",
        "sha256": "b5ca87e745457f80ba8baf027c391a59f4281decb21bf5fc870d5fabe707aa78",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "villager",
    "envelope": [
      0.04,
      1.6,
      0.17
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_okbun.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_okbun"
  },
  "npc_mansu": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.943952,
      0.330082,
      0
    ],
    "downed": {
      "groundOffset": -0.079295,
      "groundOffsets": [
        -0.011961,
        -0.012405,
        -0.017891,
        -0.025956,
        -0.036304,
        -0.041409,
        -0.035531,
        -0.029786,
        -0.050971,
        -0.075478,
        -0.079295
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
        "asset": "topview/assets/characters3d/npc_mansu.glb",
        "sha256": "55b178f69497df0c347cd908163367bec9cc94fa6806874044175505ad690a57",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "woodcutter",
    "envelope": [
      0.04,
      1.7,
      0.17
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_mansu.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_mansu"
  },
  "npc_child": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.305,
    "downAxis": [
      0.972171,
      0.234271,
      0
    ],
    "downed": {
      "groundOffset": -0.047806,
      "groundOffsets": [
        -0.008177,
        -0.008243,
        -0.011095,
        -0.018442,
        -0.037142,
        -0.065123,
        -0.07323,
        -0.054264,
        -0.044313,
        -0.045656,
        -0.047806
      ],
      "parts": [
        [
          -0.056751,
          -0.03048,
          0.210747,
          0.078684
        ],
        [
          0.053416,
          -0.003932,
          0.242198,
          0.078684
        ],
        [
          0.163583,
          0.022616,
          0.27365,
          0.078684
        ],
        [
          0.273751,
          0.049163,
          0.305102,
          0.078684
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/npc_child.glb",
        "sha256": "73dc33948ec574575b0646719d5ea3b1188b28e7ac8de8183c9abda1c2c318ed",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "villager",
    "envelope": [
      0.03,
      1,
      0.13
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_child.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_child"
  },
  "npc_child_shod": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.305,
    "downAxis": [
      -0.972171,
      0.234271,
      0
    ],
    "downed": {
      "groundOffset": -0.044513,
      "groundOffsets": [
        -0.008177,
        -0.008243,
        -0.011608,
        -0.016945,
        -0.023673,
        -0.02736,
        -0.026604,
        -0.020525,
        -0.030342,
        -0.042127,
        -0.044513
      ],
      "parts": [
        [
          0.056751,
          -0.03048,
          0.210747,
          0.078684
        ],
        [
          -0.053416,
          -0.003932,
          0.242198,
          0.078684
        ],
        [
          -0.163583,
          0.022616,
          0.27365,
          0.078684
        ],
        [
          -0.273751,
          0.049163,
          0.305102,
          0.078684
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/npc_child_shod.glb",
        "sha256": "784ee7c02d9b17ba85643ec191a287cf1d624dbfc181739fe7eb011980e2ec3c",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "villager",
    "envelope": [
      0.03,
      1,
      0.13
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_child_shod.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_child_shod"
  },
  "npc_nosung": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.943952,
      0.330082,
      0
    ],
    "downed": {
      "groundOffset": -0.079317,
      "groundOffsets": [
        -0.011961,
        -0.012422,
        -0.017979,
        -0.024471,
        -0.035557,
        -0.042884,
        -0.037167,
        -0.030618,
        -0.052455,
        -0.07561,
        -0.079317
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
        "asset": "topview/assets/characters3d/npc_nosung.glb",
        "sha256": "005d8f97e42b5101c50f38453fb228905aeea3b4af854e9ace3ea7de3b1715d5",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "medium",
    "envelope": [
      0.04,
      1.65,
      0.17
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_nosung.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_nosung"
  },
  "npc_jeja": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.53,
    "downAxis": [
      -0.943952,
      0.330082,
      0
    ],
    "downed": {
      "groundOffset": -0.078849,
      "groundOffsets": [
        -0.011961,
        -0.012384,
        -0.01797,
        -0.025018,
        -0.03486,
        -0.040673,
        -0.034623,
        -0.0299,
        -0.054909,
        -0.075137,
        -0.078849
      ],
      "parts": [
        [
          0.093763,
          0.060152,
          0.339206,
          0.13
        ],
        [
          -0.088253,
          0.1238,
          0.363145,
          0.13
        ],
        [
          -0.270268,
          0.187447,
          0.387083,
          0.13
        ],
        [
          -0.452284,
          0.251094,
          0.411022,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/npc_jeja.glb",
        "sha256": "67273f2860751eeee0d07b96eab3bb53cf43ee176f507363d17485a77aca76e4",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "medium",
    "envelope": [
      0.04,
      1.68,
      0.17
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_jeja.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_jeja"
  },
  "npc_yuheon": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.943952,
      0.330082,
      0
    ],
    "downed": {
      "groundOffset": -0.078271,
      "groundOffsets": [
        -0.00196,
        -0.005114,
        -0.01004,
        -0.011598,
        -0.015291,
        -0.016761,
        -0.014389,
        -0.013513,
        -0.043922,
        -0.073468,
        -0.078271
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
        "asset": "topview/assets/characters3d/npc_yuheon.glb",
        "sha256": "dbed2fe84fe424a560e23778ae1de429188db0b6053b50cdac96281680055660",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "keeper",
    "envelope": [
      0.04,
      1.84,
      0.17
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_yuheon.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_yuheon"
  },
  "npc_ungaek": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.943952,
      0.330082,
      0
    ],
    "downed": {
      "groundOffset": -0.129286,
      "groundOffsets": [
        -0.001959,
        -0.004799,
        -0.018557,
        -0.022984,
        -0.025426,
        -0.025156,
        -0.021273,
        -0.019883,
        -0.048569,
        -0.11195,
        -0.129286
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
        "asset": "topview/assets/characters3d/npc_ungaek.glb",
        "sha256": "78c35c2add2faf21db641e604feb00487ea34b1105ee75dcb85548323fe6cb42",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "villager",
    "envelope": [
      0.04,
      1.7,
      0.17
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_ungaek.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_ungaek"
  },
  "npc_cave_man": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.53,
    "downAxis": [
      -0.943952,
      0.330082,
      0
    ],
    "downed": {
      "groundOffset": -0.077019,
      "groundOffsets": [
        -0.011961,
        -0.012404,
        -0.017996,
        -0.024106,
        -0.035078,
        -0.041619,
        -0.03574,
        -0.028445,
        -0.048698,
        -0.072776,
        -0.077019
      ],
      "parts": [
        [
          0.093763,
          0.060152,
          0.339206,
          0.13
        ],
        [
          -0.088253,
          0.1238,
          0.363145,
          0.13
        ],
        [
          -0.270268,
          0.187447,
          0.387083,
          0.13
        ],
        [
          -0.452284,
          0.251094,
          0.411022,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/npc_cave_man.glb",
        "sha256": "edbfbe46a986b5a404130a002f3bae27e81d6a17768c033e4d39905baf230b6a",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "woodcutter",
    "envelope": [
      0.04,
      1.67,
      0.17
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_cave_man.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_cave_man"
  },
  "npc_cave_woman": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.53,
    "downAxis": [
      -0.972171,
      0.234271,
      0
    ],
    "downed": {
      "groundOffset": -0.094437,
      "groundOffsets": [
        -0.011962,
        -0.012546,
        -0.01821,
        -0.028024,
        -0.041621,
        -0.050184,
        -0.047194,
        -0.047561,
        -0.078564,
        -0.090878,
        -0.094437
      ],
      "parts": [
        [
          0.093763,
          -0.050358,
          0.348191,
          0.13
        ],
        [
          -0.088253,
          -0.006497,
          0.400154,
          0.13
        ],
        [
          -0.270268,
          0.037365,
          0.452118,
          0.13
        ],
        [
          -0.452284,
          0.081226,
          0.504082,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/npc_cave_woman.glb",
        "sha256": "9516f8012f8e4b76ce47a85ae5149b47456ba0939a0cf701c3b72de68968068f",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "villager",
    "envelope": [
      0.04,
      1.61,
      0.17
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_cave_woman.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_cave_woman"
  },
  "npc_cave_elder": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.943952,
      0.330082,
      0
    ],
    "downed": {
      "groundOffset": -0.082248,
      "groundOffsets": [
        -0.011963,
        -0.012785,
        -0.017508,
        -0.025762,
        -0.036662,
        -0.041989,
        -0.036735,
        -0.035504,
        -0.057949,
        -0.078709,
        -0.082248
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
        "asset": "topview/assets/characters3d/npc_cave_elder.glb",
        "sha256": "2f14389b858b7583fd7cd8421ebe78da9a73e3d53731779c7d65b3ca4826eabc",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "villager",
    "envelope": [
      0.04,
      1.57,
      0.17
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_cave_elder.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_cave_elder"
  },
  "minecart": {
    "version": 1,
    "profile": "minecart",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.08,
      0.4,
      0.42
    ],
    "effectCenter": 0.55,
    "downAxis": [
      1,
      0,
      0
    ],
    "source": "tools/character-pipeline/act2_rigid.mjs",
    "sockets": {
      "source": "HPX aim origin"
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/minecart.glb",
    "downed": {
      "groundOffset": -0.001106,
      "groundOffsets": [
        0,
        0,
        0,
        0,
        0.000127,
        0.001002,
        0.006737,
        0.017716,
        0.029869,
        0.035687,
        0.028102,
        0.012517,
        -0.003025,
        -0.005091,
        -0.006344,
        -0.005327,
        -0.003696,
        -0.000685,
        0.001516,
        0.001288,
        0.000339,
        -0.000976,
        -0.002266,
        -0.002694,
        -0.002365,
        -0.001682,
        -0.001087,
        -0.000906,
        -0.000925,
        -0.001003,
        -0.001111,
        -0.001217,
        -0.00126,
        -0.001225,
        -0.001169,
        -0.00112,
        -0.001106
      ],
      "parts": [
        [
          0,
          -0.46,
          0.36,
          0.3
        ],
        [
          0,
          -0.02,
          0.42,
          0.32
        ],
        [
          0,
          0.44,
          0.36,
          0.3
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/minecart.glb",
        "sha256": "10eb266763f1e9446a9a0366730c64f7d57f1687a8d80164b80475062084ef5d",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "minecart"
  },
  "waterwheel": {
    "version": 1,
    "profile": "waterwheel",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      2.06,
      0.34,
      0.62
    ],
    "effectCenter": 1.03,
    "downAxis": [
      1,
      0,
      0
    ],
    "source": "tools/character-pipeline/act2_rigid.mjs",
    "sockets": {
      "source": "HPX aim origin"
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/waterwheel.glb",
    "downed": {
      "groundOffset": -0.039574,
      "groundOffsets": [
        -0.034623,
        -0.04868,
        -0.05604,
        -0.058927,
        -0.056647,
        -0.049748,
        -0.039885,
        -0.043536,
        -0.050771,
        -0.051703,
        -0.046974,
        -0.04022,
        -0.036596,
        -0.039626,
        -0.045996,
        -0.055206,
        -0.067292,
        -0.082164,
        -0.099561,
        -0.118995,
        -0.139684,
        -0.160483,
        -0.179829,
        -0.195722,
        -0.205766,
        -0.085217,
        -0.073681,
        -0.074553,
        -0.054386,
        -0.03954,
        -0.03954,
        -0.03954,
        -0.03954,
        -0.040978,
        -0.041408,
        -0.040498,
        -0.039574
      ],
      "parts": [
        [
          0.4,
          -0.55,
          0.3,
          0.28
        ],
        [
          0.4,
          0.55,
          0.3,
          0.28
        ],
        [
          1,
          0,
          0.3,
          0.3
        ],
        [
          1.55,
          -0.5,
          0.3,
          0.28
        ],
        [
          1.55,
          0.5,
          0.3,
          0.28
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/waterwheel.glb",
        "sha256": "11a14d5686dd197dae9b0564878db4cfad1f3cc4caeaba6173296a106aa10568",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "waterwheel"
  },
  "stoneLantern": {
    "version": 1,
    "profile": "stoneLantern",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.5,
      0.3
    ],
    "effectCenter": 0.98,
    "downAxis": [
      1,
      0,
      0
    ],
    "source": "tools/character-pipeline/act2_rigid.mjs",
    "sockets": {
      "source": "HPX aim origin"
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/stoneLantern.glb",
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
          0,
          0,
          0.2,
          0.2
        ],
        [
          0.32,
          0,
          0.24,
          0.2
        ],
        [
          0.66,
          0.02,
          0.26,
          0.24
        ],
        [
          0.98,
          0.03,
          0.28,
          0.26
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/stoneLantern.glb",
        "sha256": "6719d95c1bd8705913d45d3be9672c9ac283632a6e5ff39261b7b27109d34801",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "stoneLantern"
  },
  "picks": {
    "version": 1,
    "profile": "picks",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.52,
      0.19
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.827986,
      0.560748,
      0
    ],
    "source": "tools/character-pipeline/act2_hostiles.py",
    "sockets": {
      "source": "HPX aim origin"
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/picks.glb",
    "downed": {
      "groundOffset": -0.027999,
      "groundOffsets": [
        0,
        -0.000371,
        -0.004759,
        -0.019352,
        -0.027159,
        -0.024629,
        -0.025246,
        -0.053875,
        -0.052666,
        -0.03211,
        -0.027999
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
        "asset": "topview/assets/characters3d/picks.glb",
        "sha256": "e2f36cb4d7046395c249b9effe503f6be1edd5e18251fbb5c6d94b362cbef338",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "picks"
  },
  "resonance": {
    "version": 1,
    "profile": "resonance",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.66,
      0.27
    ],
    "effectCenter": 0.53,
    "downAxis": [
      1,
      0,
      0
    ],
    "source": "tools/character-pipeline/act2_hostiles.py",
    "sockets": {
      "source": "HPX aim origin"
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/resonance.glb",
    "downed": {
      "groundOffset": 0,
      "groundOffsets": [
        0,
        0.00026,
        0.000765,
        0.00097,
        0.000869,
        0.000465,
        0,
        0,
        0,
        0.000002,
        0.000005,
        0.000009,
        0.000016,
        0.001013,
        0.002884,
        0.002794,
        0.004977,
        0.006565,
        0.007059,
        0.005935,
        0.002701,
        0.000089,
        0.000078,
        0.000062,
        0.000043,
        0.000025,
        0.00001,
        0.000001,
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
        0,
        0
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
        "asset": "topview/assets/characters3d/resonance.glb",
        "sha256": "878b6fd4f34122f483c79ad68aa2f9db3cf7f93c050bdc66204cf130be52c97c",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "resonance"
  },
  "npc_gwakjin": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.943952,
      0.330082,
      0
    ],
    "downed": {
      "groundOffset": -0.508495,
      "groundOffsets": [
        -0.00196,
        -0.004927,
        -0.009922,
        -0.011266,
        -0.014538,
        -0.01571,
        -0.22537,
        -0.427346,
        -0.503243,
        -0.509535,
        -0.508495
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
        "asset": "topview/assets/characters3d/npc_gwakjin.glb",
        "sha256": "a7407a1bcb8ab23e7436e7a0347d7cc2d808babd7e9228d7a32b055145443fa8",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "woodcutter",
    "envelope": [
      0.04,
      1.76,
      0.17
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_gwakjin.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_gwakjin"
  },
  "npc_soldier": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.943952,
      0.330082,
      0
    ],
    "downed": {
      "groundOffset": -0.478584,
      "groundOffsets": [
        -0.011964,
        -0.013197,
        -0.018,
        -0.025044,
        -0.034,
        -0.040778,
        -0.236857,
        -0.421651,
        -0.480561,
        -0.479701,
        -0.478584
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
        "asset": "topview/assets/characters3d/npc_soldier.glb",
        "sha256": "66fe98d2ddbffebc04572164e493dbf17636d0683a0a02923df74449a9d14ba7",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "woodcutter",
    "envelope": [
      0.04,
      1.7,
      0.17
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_soldier.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_soldier"
  },
  "npc_porter": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.943952,
      0.330082,
      0
    ],
    "downed": {
      "groundOffset": -0.078813,
      "groundOffsets": [
        -0.011961,
        -0.012404,
        -0.017972,
        -0.025322,
        -0.035625,
        -0.041699,
        -0.035606,
        -0.028839,
        -0.050928,
        -0.075053,
        -0.078813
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
        "asset": "topview/assets/characters3d/npc_porter.glb",
        "sha256": "c9d3675ce9621021f1bcf8a4cb604a9f38221e0625bb3142c1343a2052d7ab83",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "woodcutter",
    "envelope": [
      0.04,
      1.67,
      0.17
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_porter.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_porter"
  },
  "npc_townswoman": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.972171,
      0.234271,
      0
    ],
    "downed": {
      "groundOffset": -0.101577,
      "groundOffsets": [
        -0.011963,
        -0.012887,
        -0.018452,
        -0.027786,
        -0.040789,
        -0.048688,
        -0.046752,
        -0.048895,
        -0.078718,
        -0.097963,
        -0.101577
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
        "asset": "topview/assets/characters3d/npc_townswoman.glb",
        "sha256": "53ac28b4a09e7a2425ebcf87fe3d13d5961dd53707ddbbda640fa1b9149ed2c6",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "villager",
    "envelope": [
      0.04,
      1.61,
      0.17
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_townswoman.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_townswoman"
  },
  "npc_townsman": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.53,
    "downAxis": [
      -0.943952,
      0.330082,
      0
    ],
    "downed": {
      "groundOffset": -0.085212,
      "groundOffsets": [
        -0.011961,
        -0.012408,
        -0.017991,
        -0.024192,
        -0.035254,
        -0.041871,
        -0.036061,
        -0.031524,
        -0.056651,
        -0.081422,
        -0.085212
      ],
      "parts": [
        [
          0.093763,
          0.060152,
          0.339206,
          0.13
        ],
        [
          -0.088253,
          0.1238,
          0.363145,
          0.13
        ],
        [
          -0.270268,
          0.187447,
          0.387083,
          0.13
        ],
        [
          -0.452284,
          0.251094,
          0.411022,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/npc_townsman.glb",
        "sha256": "9321354ec914c09d1fa64126e1f93b0fdb5335e87ecd574e957446ec870bf4ba",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "villager",
    "envelope": [
      0.04,
      1.68,
      0.17
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_townsman.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_townsman"
  },
  "npc_boatman": {
    "version": 1,
    "root": [
      0,
      0,
      0
    ],
    "effectCenter": 0.53,
    "downAxis": [
      -0.943952,
      0.330082,
      0
    ],
    "downed": {
      "groundOffset": -0.076673,
      "groundOffsets": [
        -0.011963,
        -0.012807,
        -0.018195,
        -0.025483,
        -0.035978,
        -0.042849,
        -0.037398,
        -0.030244,
        -0.049525,
        -0.072576,
        -0.076673
      ],
      "parts": [
        [
          0.093763,
          0.060152,
          0.339206,
          0.13
        ],
        [
          -0.088253,
          0.1238,
          0.363145,
          0.13
        ],
        [
          -0.270268,
          0.187447,
          0.387083,
          0.13
        ],
        [
          -0.452284,
          0.251094,
          0.411022,
          0.13
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/npc_boatman.glb",
        "sha256": "a790776bcb03e908f286525163be5a798059c6720586029f6d56773cfdaa648d",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "profile": "woodcutter",
    "envelope": [
      0.04,
      1.61,
      0.17
    ],
    "source": "tools/rebirth/folk/cast.py",
    "asset": "topview/assets/characters3d/npc_boatman.glb",
    "sockets": {
      "source": "HPX ally action origin"
    },
    "legacyAttackProxy": true,
    "model": "npc_boatman"
  },
  "seal_guard": {
    "version": 1,
    "profile": "sealGuard",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.9,
      0.23
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.827986,
      0.560748,
      0
    ],
    "source": "tools/character-pipeline/act3_hostiles.py",
    "sockets": {
      "source": "HPX aim origin"
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/seal_guard.glb",
    "downed": {
      "groundOffset": -0.069899,
      "groundOffsets": [
        -0.000003,
        -0.001921,
        -0.010721,
        -0.021815,
        -0.027614,
        -0.025119,
        -0.021709,
        -0.020249,
        -0.046472,
        -0.065809,
        -0.069899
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
        "asset": "topview/assets/characters3d/seal_guard.glb",
        "sha256": "92207cf4d1e5e9ac3477be61c087998acfc13ecff1c8b26727755335d12abd28",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "seal_guard"
  },
  "seal_archer": {
    "version": 1,
    "profile": "sealArcher",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.86,
      0.19
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.827986,
      0.560748,
      0
    ],
    "source": "tools/character-pipeline/act3_hostiles.py",
    "sockets": {
      "source": "HPX aim origin"
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/seal_archer.glb",
    "downed": {
      "groundOffset": -0.065431,
      "groundOffsets": [
        -0.000003,
        -0.001865,
        -0.010409,
        -0.02118,
        -0.02681,
        -0.024388,
        -0.021187,
        -0.019883,
        -0.041795,
        -0.06146,
        -0.065431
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
        "asset": "topview/assets/characters3d/seal_archer.glb",
        "sha256": "055083805360e45c51195f5f22c3e1f5b9b78c9f799c9aefc9b87186c01d866f",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "seal_archer"
  },
  "taerok": {
    "version": 1,
    "profile": "taerok",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      2.18,
      0.25
    ],
    "effectCenter": 0.53,
    "downAxis": [
      0.827986,
      0.560748,
      0
    ],
    "source": "tools/character-pipeline/act3_hostiles.py",
    "sockets": {
      "source": "HPX aim origin"
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/taerok.glb",
    "downed": {
      "groundOffset": -0.230505,
      "groundOffsets": [
        -0.086762,
        -0.072001,
        -0.02311,
        -0.024781,
        -0.033218,
        -0.223369,
        -0.311327,
        -0.265954,
        -0.246322,
        -0.238505,
        -0.230505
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
        "asset": "topview/assets/characters3d/taerok.glb",
        "sha256": "7a3b23dafe6954473e82fbde96594d6a3c41cdf3848b9f34bd8e6530645ba718",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "taerok"
  },
  "paper_shade": {
    "version": 1,
    "profile": "ledgerGhost",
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
      0.827986,
      0.560748,
      0
    ],
    "source": "tools/character-pipeline/act3_hostiles.py",
    "sockets": {
      "source": "HPX aim origin"
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/paper_shade.glb",
    "downed": {
      "groundOffset": -0.121726,
      "groundOffsets": [
        -0.000003,
        -0.001849,
        -0.010313,
        -0.020981,
        -0.027577,
        -0.025009,
        -0.108378,
        -0.17557,
        -0.154986,
        -0.126387,
        -0.121726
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
        "asset": "topview/assets/characters3d/paper_shade.glb",
        "sha256": "0d54676c01dbbbc3898bb8690f75e4acdcd84585739c5586d59d53c16ff746ba",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "paper_shade"
  },
  "drowned": {
    "version": 1,
    "profile": "drowned",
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
      0.827986,
      0.560748,
      0
    ],
    "source": "tools/character-pipeline/act3_hostiles.py",
    "sockets": {
      "source": "HPX aim origin"
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/drowned.glb",
    "downed": {
      "groundOffset": -0.196275,
      "groundOffsets": [
        -0.000003,
        -0.001831,
        -0.01021,
        -0.020771,
        -0.048801,
        -0.079585,
        -0.073834,
        -0.072293,
        -0.096441,
        -0.179503,
        -0.196275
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
        "asset": "topview/assets/characters3d/drowned.glb",
        "sha256": "47d397e3ab9e8ae803ac746445be3dae774d414e8f8115a98350c33b99339a8b",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "drowned"
  },
  "haul_cart": {
    "version": 1,
    "profile": "minecart",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      1.4,
      0.4,
      0.42
    ],
    "effectCenter": 0.66,
    "downAxis": [
      1,
      0,
      0
    ],
    "source": "tools/character-pipeline/act2_rigid.mjs",
    "sockets": {
      "source": "HPX aim origin"
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/haul_cart.glb",
    "downed": {
      "groundOffset": -0.001106,
      "groundOffsets": [
        0,
        0,
        0,
        0,
        0.000127,
        0.001002,
        0.006737,
        0.017716,
        0.029869,
        0.035687,
        0.028102,
        0.012517,
        -0.003025,
        -0.005091,
        -0.006344,
        -0.005327,
        -0.003696,
        -0.000685,
        0.001516,
        0.001288,
        0.000339,
        -0.000976,
        -0.002266,
        -0.002694,
        -0.002365,
        -0.001682,
        -0.001087,
        -0.000906,
        -0.000925,
        -0.001003,
        -0.001111,
        -0.001217,
        -0.00126,
        -0.001225,
        -0.001169,
        -0.00112,
        -0.001106
      ],
      "parts": [
        [
          0,
          -0.46,
          0.36,
          0.3
        ],
        [
          0,
          -0.02,
          0.42,
          0.32
        ],
        [
          0,
          0.44,
          0.36,
          0.3
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/haul_cart.glb",
        "sha256": "63916cbf52aa08e3aa582ec16a48e58f8d80d1d1fb16f5acab154925da00da49",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "haul_cart"
  },
  "mudCrab": {
    "version": 1,
    "profile": "mudCrab",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      0.98,
      0.46,
      0.5
    ],
    "effectCenter": 0.55,
    "downAxis": [
      1,
      0,
      0
    ],
    "source": "tools/character-pipeline/act4_rigid.mjs",
    "sockets": {
      "source": "HPX aim origin"
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/mudCrab.glb",
    "downed": {
      "groundOffset": 0.252185,
      "groundOffsets": [
        0.001769,
        0.000055,
        -0.003403,
        -0.00447,
        -0.004295,
        -0.001217,
        0.006201,
        0.017227,
        0.031865,
        0.05012,
        0.073515,
        0.100595,
        0.131392,
        0.165943,
        0.205075,
        0.239097,
        0.252943,
        0.252418,
        0.252185,
        0.252185,
        0.252185,
        0.252185,
        0.252185,
        0.252185,
        0.252185,
        0.252185,
        0.252185,
        0.252185,
        0.252185,
        0.252185,
        0.252185,
        0.252185,
        0.252185,
        0.252185,
        0.252185,
        0.252185,
        0.252185
      ],
      "parts": [
        [
          0,
          -0.2,
          0.4,
          0.26
        ],
        [
          0,
          0.35,
          0.44,
          0.26
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/mudCrab.glb",
        "sha256": "41faf3ccd5334bd61a8ab5d9c9b2d32196b2af915a75474d6e0807253c025218",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "mudCrab"
  },
  "seaLamp": {
    "version": 1,
    "profile": "seaLamp",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.55,
      1.7,
      0.4
    ],
    "effectCenter": 1.24,
    "downAxis": [
      1,
      0,
      0
    ],
    "source": "tools/character-pipeline/act4_rigid.mjs",
    "sockets": {
      "source": "HPX aim origin"
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/seaLamp.glb",
    "downed": {
      "groundOffset": 0.225272,
      "groundOffsets": [
        -0.317251,
        -0.317302,
        -0.317304,
        -0.317021,
        -0.316539,
        -0.314496,
        -0.30504,
        -0.289121,
        -0.266887,
        -0.238758,
        -0.203008,
        -0.163085,
        -0.120066,
        -0.075196,
        -0.029058,
        0.016536,
        0.059178,
        0.097455,
        0.13014,
        0.156814,
        0.176201,
        0.188504,
        0.198378,
        0.227675,
        0.231587,
        0.231224,
        0.230787,
        0.230275,
        0.229688,
        0.229054,
        0.22839,
        0.227714,
        0.227061,
        0.226473,
        0.225963,
        0.225553,
        0.225272
      ],
      "parts": [
        [
          0,
          0,
          0.3,
          0.22
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/seaLamp.glb",
        "sha256": "5a92c68541ea8826e9221dd17634624319575b9105521b0d4874351d6674f8b6",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "seaLamp"
  },
  "netGhost": {
    "version": 1,
    "profile": "netGhost",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      3.3,
      0.95,
      0.8
    ],
    "effectCenter": 1.7,
    "downAxis": [
      1,
      0,
      0
    ],
    "source": "tools/character-pipeline/act4_rigid.mjs",
    "sockets": {
      "source": "HPX aim origin"
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/netGhost.glb",
    "downed": {
      "groundOffset": 2.022503,
      "groundOffsets": [
        0.171968,
        0.171968,
        0.171968,
        0.171968,
        0.171968,
        0.171968,
        0.171968,
        0.171968,
        0.171968,
        0.171968,
        0.171968,
        0.171968,
        0.171968,
        0.171968,
        0.171968,
        0.171968,
        0.171968,
        0.336863,
        0.579063,
        0.866703,
        1.190572,
        1.544354,
        1.845277,
        2.011437,
        2.004035,
        2.008785,
        2.015568,
        2.021246,
        2.024562,
        2.025511,
        2.024856,
        2.023685,
        2.022799,
        2.022315,
        2.022195,
        2.022312,
        2.022503
      ],
      "parts": [
        [
          0,
          -0.5,
          0.8,
          0.45
        ],
        [
          0,
          0.6,
          0.75,
          0.45
        ],
        [
          0,
          1.7,
          0.6,
          0.4
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/netGhost.glb",
        "sha256": "db82df248a6b66144f9861eaa970434c7b497ea2a5d2b41fee11678bbae7be5d",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "netGhost"
  },
  "lampKeeper": {
    "version": 1,
    "profile": "lampKeeper",
    "root": [
      0,
      0,
      0
    ],
    "envelope": [
      0.04,
      2.3,
      0.5,
      0.42
    ],
    "effectCenter": 1.25,
    "downAxis": [
      1,
      0,
      0
    ],
    "source": "tools/character-pipeline/act4_rigid.mjs",
    "sockets": {
      "source": "HPX aim origin"
    },
    "legacyAttackProxy": true,
    "asset": "topview/assets/characters3d/lampKeeper.glb",
    "downed": {
      "groundOffset": 0.66,
      "groundOffsets": [
        0.04887,
        0.053668,
        0.071228,
        0.097128,
        0.128174,
        0.161767,
        0.195582,
        0.227594,
        0.255848,
        0.279663,
        0.298784,
        0.313277,
        0.323384,
        0.328617,
        0.331018,
        0.332985,
        0.335328,
        0.339683,
        0.3576,
        0.379683,
        0.4051,
        0.43385,
        0.465933,
        0.50135,
        0.5401,
        0.583017,
        0.629267,
        0.65405,
        0.66,
        0.66,
        0.66,
        0.66,
        0.66,
        0.66,
        0.66,
        0.66,
        0.66
      ],
      "parts": [
        [
          0,
          -0.1,
          0.4,
          0.4
        ],
        [
          0,
          0.55,
          0.42,
          0.42
        ],
        [
          0,
          1.15,
          0.36,
          0.36
        ]
      ],
      "source": {
        "asset": "topview/assets/characters3d/lampKeeper.glb",
        "sha256": "4947b993d094dcd9ba5139dc3654ff7dcd99fcf97dd18da1858969a6ce494632",
        "clip": "Death",
        "phase": 0.999
      }
    },
    "model": "lampKeeper"
  }
};
