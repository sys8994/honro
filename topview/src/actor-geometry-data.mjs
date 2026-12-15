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
    "source": "art/characters3d/seolo/release-polish.json",
    "sockets": {
      "source": "seolo-launch.mjs authored V3.1",
      "fallback": null
    },
    "hero": true,
    "asset": "topview/assets/characters3d/seolo.glb",
    "downed": {
      "groundOffset": 0.242788,
      "groundOffsets": [
        -0.001703,
        -0.001061,
        -0.000071,
        -0.002096,
        -0.002521,
        -0.003051,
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
        "sha256": "972db35d8d8ade93484756728a467242bcdb7fc73865c020167dc04bdb049972",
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
    "source": "art/characters3d/damheo/release-polish.json",
    "sockets": {
      "source": "topview/assets/characters3d/damheo.glb",
      "sha256": "42ce6b2ca7d2c302242b7010864bd8460db07525b10b4e1018cb3f7fb62feb0a",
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
        "sha256": "42ce6b2ca7d2c302242b7010864bd8460db07525b10b4e1018cb3f7fb62feb0a",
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
    "source": "art/characters3d/hwigyeom/release-polish.json",
    "sockets": {
      "source": "topview/assets/characters3d/hwigyeom.glb",
      "sha256": "6ebee7fefb50429d67af3f87086f05eabf51c75d0f5da6018bf631f6a67d949f",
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
        "sha256": "6ebee7fefb50429d67af3f87086f05eabf51c75d0f5da6018bf631f6a67d949f",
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
      "sha256": "22594a8fdcffdc18fc24cee5ebad4a7c3ff458302cf12ae3e4d3a810e08ad9b6",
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
        -0.010347,
        -0.010008,
        -0.0096,
        -0.008472,
        -0.008604,
        -0.010998,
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
        "sha256": "22594a8fdcffdc18fc24cee5ebad4a7c3ff458302cf12ae3e4d3a810e08ad9b6",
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
      "groundOffset": -0.086172,
      "groundOffsets": [
        -0.06547,
        -0.076314,
        -0.087569,
        -0.098595,
        -0.108732,
        -0.117355,
        -0.121917,
        -0.120287,
        -0.113572,
        -0.103514,
        -0.092444,
        -0.073632,
        -0.054562,
        -0.044233,
        -0.04604,
        -0.062096,
        -0.072119,
        -0.085768,
        -0.105613,
        -0.131,
        -0.11283,
        -0.097738,
        -0.076627,
        -0.064216,
        -0.059393,
        -0.060774,
        -0.066908,
        -0.076124,
        -0.086172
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
        "sha256": "9093b6be21c5858af85b4f44ee4b2b83986e3c641e20a12f0a931649bd0ee381",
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
      "groundOffset": -0.169783,
      "groundOffsets": [
        -0.089213,
        -0.098549,
        -0.106873,
        -0.113745,
        -0.118994,
        -0.122708,
        -0.125204,
        -0.126993,
        -0.128734,
        -0.131178,
        -0.135115,
        -0.1413,
        -0.15038,
        -0.162818,
        -0.178823,
        -0.177248,
        -0.17083,
        -0.167077,
        -0.164931,
        -0.165505,
        -0.167902,
        -0.171242,
        -0.174741,
        -0.177771,
        -0.172803,
        -0.168413,
        -0.164553,
        -0.164973,
        -0.169783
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
        "sha256": "5a3838ca7fcf7e1c087248f805625ebf2bbdf096e6303d8ab16bd384367877f4",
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
        "sha256": "ef2985ae3cea435915491f797e103aca351b08041bad666a8489c6a2dd00a615",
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
        "sha256": "203eb5855d405ca13ebbf48feb482fc1f8e3a888d14646381d3664cc4317226c",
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
        "sha256": "67aae5d9e5f1106035f7aaab128d8f40c346ab68b4891a4c1a9f04b25c52cdb0",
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
      "groundOffset": -0.493433,
      "groundOffsets": [
        -0.161842,
        -0.178389,
        -0.195205,
        -0.20978,
        -0.21762,
        -0.218319,
        -0.21267,
        -0.202423,
        -0.189993,
        -0.178409,
        -0.170584,
        -0.168797,
        -0.174624,
        -0.188682,
        -0.210609,
        -0.239299,
        -0.273113,
        -0.310077,
        -0.348057,
        -0.384919,
        -0.418633,
        -0.447504,
        -0.470153,
        -0.485528,
        -0.492868,
        -0.493433,
        -0.493433,
        -0.493433,
        -0.493433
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
        "sha256": "6a5adb1973dfd22119a58647931fd135bcf925d3ccb1a0d13c04ee08033b6ea0",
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
      "groundOffset": 0.064243,
      "groundOffsets": [
        -0.003565,
        -0.000832,
        0.001744,
        0.00415,
        0.00885,
        0.01879,
        0.030894,
        0.045278,
        0.0643,
        0.0832,
        0.100651,
        0.115237,
        0.125973,
        0.132198,
        0.134254,
        0.13199,
        0.12619,
        0.116952,
        0.105005,
        0.09146,
        0.077523,
        0.064424,
        0.059414,
        0.062245,
        0.060634,
        0.051389,
        0.061664,
        0.064243,
        0.064243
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
        "sha256": "005b8e6f920dfcc15b4f198027aad0f1d54e4bde3d58e0d2340fd895bc7404e4",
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
      "groundOffset": 0.08111,
      "groundOffsets": [
        -0.010228,
        -0.010228,
        -0.010228,
        -0.010228,
        -0.010228,
        -0.010228,
        -0.010174,
        -0.005859,
        0.0038,
        0.015834,
        0.026747,
        0.033123,
        0.0374,
        0.034729,
        0.023674,
        0.003653,
        -0.023119,
        -0.037824,
        -0.049095,
        0.007013,
        0.06192,
        0.08111,
        0.069838,
        0.049859,
        0.046008,
        0.063118,
        0.07983,
        0.08111,
        0.08111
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
        "sha256": "c44d9286d48501f624cbdbf07b117f7f0eb11cccfdeef4c97739f7613cb62c64",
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
      "groundOffset": 0.086712,
      "groundOffsets": [
        -0.00416,
        -0.00009,
        0.004186,
        0.008698,
        0.014703,
        0.022027,
        0.039632,
        0.060797,
        0.083475,
        0.106222,
        0.127653,
        0.146472,
        0.161518,
        0.171834,
        0.176754,
        0.175987,
        0.169682,
        0.158443,
        0.143288,
        0.125555,
        0.106777,
        0.088552,
        0.076991,
        0.073765,
        0.084826,
        0.086712,
        0.086712,
        0.086712,
        0.086712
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
        "sha256": "67374f69cf28249d9c98f8972b3f1f04e5ef0c0ab8565f3673b15e1d23bbaae5",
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
        -0.151055,
        -0.155351,
        -0.159439,
        -0.160501,
        -0.152719,
        -0.136931,
        -0.114564,
        -0.087295,
        -0.056972,
        -0.025531,
        0.006895,
        0.038054,
        0.065095,
        0.086685,
        0.101918,
        0.110387,
        0.112216,
        0.108051,
        0.100143,
        0.090422,
        0.093825,
        0.11535,
        0.123419,
        0.120526,
        0.123207,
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
        "sha256": "0b7b5db7829ba3cf556304936371731882b7bdad9fdf5cea85dd21f02cfab95e",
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
      "groundOffset": -0.060082,
      "groundOffsets": [
        -0.11161,
        -0.121655,
        -0.13013,
        -0.135993,
        -0.129081,
        -0.114129,
        -0.094968,
        -0.07223,
        -0.046772,
        -0.019753,
        0.007334,
        0.032703,
        0.054401,
        0.070519,
        0.079436,
        0.080061,
        0.07202,
        0.055725,
        0.041974,
        0.027449,
        0.008679,
        -0.0125,
        -0.034233,
        -0.049283,
        -0.052824,
        -0.051121,
        -0.051506,
        -0.05323,
        -0.060082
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
        "sha256": "5b08a1fdaee7654367631e7a52262402ad2fd093040d21b299a35defba3806fb",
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
      "groundOffset": -0.060082,
      "groundOffsets": [
        -0.11161,
        -0.121655,
        -0.13013,
        -0.135993,
        -0.129081,
        -0.114129,
        -0.094968,
        -0.07223,
        -0.046772,
        -0.019753,
        0.007334,
        0.032703,
        0.054401,
        0.070519,
        0.079436,
        0.080061,
        0.07202,
        0.055725,
        0.041974,
        0.027449,
        0.008679,
        -0.0125,
        -0.034233,
        -0.049283,
        -0.052824,
        -0.051121,
        -0.051506,
        -0.05323,
        -0.060082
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
        "sha256": "6a6d4d2b4c83462b14cdb71b125c867de130450315a1f1c5d18d9165235b0190",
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
      "groundOffset": -0.016897,
      "groundOffsets": [
        -0.111578,
        -0.121565,
        -0.128953,
        -0.134743,
        -0.128523,
        -0.11363,
        -0.094491,
        -0.071727,
        -0.046187,
        -0.019023,
        0.008273,
        0.033908,
        0.055923,
        0.072392,
        0.081677,
        0.082671,
        0.07498,
        0.058999,
        0.041738,
        0.026136,
        0.007381,
        -0.013767,
        -0.033909,
        -0.036012,
        -0.022089,
        -0.013974,
        -0.010517,
        -0.010592,
        -0.016897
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
        "sha256": "b7f5b4ccbb15d8d1236310a5906df9159ec64b61139c6161ee358bf955f5cc12",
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
      "groundOffset": 0.021948,
      "groundOffsets": [
        -0.111578,
        -0.121565,
        -0.128953,
        -0.134743,
        -0.128523,
        -0.11363,
        -0.094491,
        -0.071727,
        -0.046187,
        -0.019023,
        0.008273,
        0.033908,
        0.055923,
        0.072392,
        0.081677,
        0.082671,
        0.07498,
        0.079096,
        0.089616,
        0.095284,
        0.096302,
        0.091951,
        0.083341,
        0.071641,
        0.058014,
        0.043576,
        0.037256,
        0.030494,
        0.021948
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
        "sha256": "2d20bfcb0df5d10904edb7bcddf874d586ef3bf8e0588fccf3ca634c93656e91",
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
      "groundOffset": 0.101757,
      "groundOffsets": [
        -0.002776,
        -0.002776,
        -0.002776,
        -0.002948,
        -0.003758,
        -0.005486,
        -0.008548,
        -0.013438,
        -0.020645,
        -0.030584,
        -0.03649,
        -0.027033,
        -0.019916,
        -0.015592,
        -0.014299,
        -0.016046,
        -0.020605,
        -0.009082,
        0.00067,
        0.007474,
        0.016686,
        0.050523,
        0.076073,
        0.093058,
        0.101132,
        0.101757,
        0.101757,
        0.101757,
        0.101757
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
        "sha256": "d213835a4f8468fa26ca771c4276b994b11d7652aedb0e83bd6da48e6d2c54f3",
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
      "groundOffset": -0.049229,
      "groundOffsets": [
        -0.11161,
        -0.121655,
        -0.13013,
        -0.135993,
        -0.129081,
        -0.114129,
        -0.094968,
        -0.07223,
        -0.046772,
        -0.019753,
        0.007334,
        0.032703,
        0.054401,
        0.070519,
        0.079436,
        0.080061,
        0.07202,
        0.055725,
        0.041974,
        0.027449,
        0.008679,
        -0.0125,
        -0.034233,
        -0.049283,
        -0.047558,
        -0.040681,
        -0.038924,
        -0.041943,
        -0.049229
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
        "sha256": "43b9ab8eb25934c313af366d650c63038c50a9d6a422a2c49dc2dceb29a0a736",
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
      "groundOffset": 0.033029,
      "groundOffsets": [
        -0.003565,
        -0.003565,
        -0.003565,
        -0.003026,
        0.003374,
        0.015255,
        0.030765,
        0.048661,
        0.067598,
        0.086488,
        0.103873,
        0.118395,
        0.129044,
        0.135106,
        0.136999,
        0.134178,
        0.127235,
        0.116895,
        0.103616,
        0.088591,
        0.07314,
        0.058617,
        0.046403,
        0.037708,
        0.03337,
        0.033029,
        0.033029,
        0.033029,
        0.033029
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
        "sha256": "ff9630bbf780b8ca136895f669789e6c31683fdbe6ab54a87d02e0a695c8b744",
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
        "sha256": "d472a886a66f3d1d4af85989aa25a6f083eca4529a0b63ead1a88ee77fb4f65d",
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
        "sha256": "dee31cd725645463339137a1ade24e7422ad3244b9a729008fa4235222db0d1f",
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
        "sha256": "64dbd4204bc8e0c3164ab29862d2a82b4876afd98c1720cd4f8a164cb8d9a2da",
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
        "sha256": "56767e2fb23f76226a5e9cc8b031b323b5f01c3ba49cab51e523cdc6e280560d",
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
        "sha256": "1f303c3933c1e0123b10a031643c20f040d54f827797b1028c21b7c94b9ec09f",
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
        "sha256": "c951dd2dd8b90142817a58a4c4bedd2b00ba4aa6729c30b3d5ca711d40d7bb6d",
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
        "sha256": "bff0d36e673aab412dbc82e466a596fb28e47e092882d474351fd2ff7d390008",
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
        "sha256": "57c48e8cf3e20d810fb2c13081ce173222056f0d527194754387dd4a4a4a04ed",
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
        "sha256": "2ca4a4f0abee5367272955f11d2b48101bcbe88578fe2e28e636acd6aef707fc",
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
