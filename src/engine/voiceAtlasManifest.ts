// Auto-generated exact audio atlas timestamps for natural offline neural TTS voice banks.
export type AtlasClipName =
  | 'greet'
  | 'warm'
  | 'laugh'
  | 'angry'
  | 'shy'
  | 'sad'
  | 'question'
  | 'ack';

export type OfflineAnimeCastId =
  | 'heroine_sweet'
  | 'lady_noble'
  | 'rogue_spunky'
  | 'crone_mystic'
  | 'hero_youth'
  | 'sage_scholar'
  | 'warrior_gruff'
  | 'trickster_imp'
  | 'beast_titan'
  | 'slime_sprite';

export type IntroNarratorSceneId =
  | 'final_crossing'
  | 'ember_patron'
  | 'pact_of_ash'
  | 'second_life';

export interface AtlasClipTiming {
  offset: number;
  dur: number;
}

export const OFFLINE_VOICE_ATLAS_TIMINGS: Record<
  OfflineAnimeCastId,
  Record<AtlasClipName, AtlasClipTiming>
> = {
  "heroine_sweet": {
    "greet": {
      "offset": 0,
      "dur": 2.4342
    },
    "warm": {
      "offset": 2.5942,
      "dur": 2.2531
    },
    "laugh": {
      "offset": 5.0073,
      "dur": 2.647
    },
    "angry": {
      "offset": 7.8143,
      "dur": 1.3084
    },
    "shy": {
      "offset": 9.2827,
      "dur": 2.4421
    },
    "sad": {
      "offset": 11.8848,
      "dur": 1.9125
    },
    "question": {
      "offset": 13.9573,
      "dur": 1.8711
    },
    "ack": {
      "offset": 15.9884,
      "dur": 1.4019
    }
  },
  "lady_noble": {
    "greet": {
      "offset": 0,
      "dur": 2.2755
    },
    "warm": {
      "offset": 2.4355,
      "dur": 2.3844
    },
    "laugh": {
      "offset": 4.9799,
      "dur": 2.0587
    },
    "angry": {
      "offset": 7.1986,
      "dur": 1.8248
    },
    "shy": {
      "offset": 9.1834,
      "dur": 1.8782
    },
    "sad": {
      "offset": 11.2216,
      "dur": 2.3563
    },
    "question": {
      "offset": 13.7379,
      "dur": 2.0156
    },
    "ack": {
      "offset": 15.9135,
      "dur": 1.4003
    }
  },
  "rogue_spunky": {
    "greet": {
      "offset": 0,
      "dur": 2.0408
    },
    "warm": {
      "offset": 2.2008,
      "dur": 1.9646
    },
    "laugh": {
      "offset": 4.3254,
      "dur": 1.8812
    },
    "angry": {
      "offset": 6.3666,
      "dur": 1.9341
    },
    "shy": {
      "offset": 8.4607,
      "dur": 1.9634
    },
    "sad": {
      "offset": 10.5841,
      "dur": 1.8134
    },
    "question": {
      "offset": 12.5575,
      "dur": 1.91
    },
    "ack": {
      "offset": 14.6275,
      "dur": 1.3379
    }
  },
  "crone_mystic": {
    "greet": {
      "offset": 0,
      "dur": 2.2839
    },
    "warm": {
      "offset": 2.4439,
      "dur": 2.3375
    },
    "laugh": {
      "offset": 4.9414,
      "dur": 2.3277
    },
    "angry": {
      "offset": 7.4291,
      "dur": 2.4458
    },
    "shy": {
      "offset": 10.0349,
      "dur": 2.792
    },
    "sad": {
      "offset": 12.9869,
      "dur": 2.4257
    },
    "question": {
      "offset": 15.5726,
      "dur": 2.1302
    },
    "ack": {
      "offset": 17.8628,
      "dur": 1.1638
    }
  },
  "slime_sprite": {
    "greet": {
      "offset": 0,
      "dur": 1.6997
    },
    "warm": {
      "offset": 1.8597,
      "dur": 1.8882
    },
    "laugh": {
      "offset": 3.9079,
      "dur": 1.9178
    },
    "angry": {
      "offset": 5.9857,
      "dur": 1.5675
    },
    "shy": {
      "offset": 7.7132,
      "dur": 1.659
    },
    "sad": {
      "offset": 9.5322,
      "dur": 1.7412
    },
    "question": {
      "offset": 11.4334,
      "dur": 1.5656
    },
    "ack": {
      "offset": 13.159,
      "dur": 0.6303
    }
  },
  "hero_youth": {
    "greet": {
      "offset": 0,
      "dur": 1.7285
    },
    "warm": {
      "offset": 1.8885,
      "dur": 1.6242
    },
    "laugh": {
      "offset": 3.6727,
      "dur": 1.5679
    },
    "angry": {
      "offset": 5.4006,
      "dur": 1.7954
    },
    "shy": {
      "offset": 7.356,
      "dur": 2.0334
    },
    "sad": {
      "offset": 9.5494,
      "dur": 1.8826
    },
    "question": {
      "offset": 11.592,
      "dur": 1.5836
    },
    "ack": {
      "offset": 13.3356,
      "dur": 0.6927
    }
  },
  "sage_scholar": {
    "greet": {
      "offset": 0,
      "dur": 1.3452
    },
    "warm": {
      "offset": 1.5052,
      "dur": 2.1
    },
    "laugh": {
      "offset": 3.7652,
      "dur": 2.2576
    },
    "angry": {
      "offset": 6.1828,
      "dur": 1.6844
    },
    "shy": {
      "offset": 8.0272,
      "dur": 1.7697
    },
    "sad": {
      "offset": 9.9569,
      "dur": 2.3518
    },
    "question": {
      "offset": 12.4687,
      "dur": 1.5621
    },
    "ack": {
      "offset": 14.1908,
      "dur": 1.1627
    }
  },
  "warrior_gruff": {
    "greet": {
      "offset": 0,
      "dur": 1.9198
    },
    "warm": {
      "offset": 2.0798,
      "dur": 1.9448
    },
    "laugh": {
      "offset": 4.1846,
      "dur": 1.8898
    },
    "angry": {
      "offset": 6.2344,
      "dur": 1.8965
    },
    "shy": {
      "offset": 8.2909,
      "dur": 1.6715
    },
    "sad": {
      "offset": 10.1224,
      "dur": 2.4488
    },
    "question": {
      "offset": 12.7312,
      "dur": 1.7426
    },
    "ack": {
      "offset": 14.6338,
      "dur": 1.5593
    }
  },
  "trickster_imp": {
    "greet": {
      "offset": 0,
      "dur": 1.8018
    },
    "warm": {
      "offset": 1.9618,
      "dur": 2.3247
    },
    "laugh": {
      "offset": 4.4465,
      "dur": 1.2461
    },
    "angry": {
      "offset": 5.8526,
      "dur": 1.8659
    },
    "shy": {
      "offset": 7.8785,
      "dur": 1.7772
    },
    "sad": {
      "offset": 9.8157,
      "dur": 1.6609
    },
    "question": {
      "offset": 11.6366,
      "dur": 2.311
    },
    "ack": {
      "offset": 14.1076,
      "dur": 0.928
    }
  },
  "beast_titan": {
    "greet": {
      "offset": 0,
      "dur": 2.3796
    },
    "warm": {
      "offset": 2.5396,
      "dur": 2.2761
    },
    "laugh": {
      "offset": 4.9757,
      "dur": 2.1075
    },
    "angry": {
      "offset": 7.2432,
      "dur": 2.034
    },
    "shy": {
      "offset": 9.4372,
      "dur": 1.3949
    },
    "sad": {
      "offset": 10.9921,
      "dur": 1.9717
    },
    "question": {
      "offset": 13.1238,
      "dur": 1.5648
    },
    "ack": {
      "offset": 14.8486,
      "dur": 0.6232
    }
  }
};

export const OFFLINE_INTRO_NARRATOR_TIMINGS: Record<IntroNarratorSceneId, AtlasClipTiming> = {
  "final_crossing": {
    "offset": 0,
    "dur": 3.7978
  },
  "ember_patron": {
    "offset": 3.9578,
    "dur": 2.8173
  },
  "pact_of_ash": {
    "offset": 6.9351,
    "dur": 3.3205
  },
  "second_life": {
    "offset": 10.4156,
    "dur": 4.441
  }
};
