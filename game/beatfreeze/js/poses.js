(function (global) {
  'use strict';

  const BF = (global.BeatFreeze = global.BeatFreeze || {});

  const COLORS = {
    paper: '#F6F1E7',
    paperDeep: '#EAE2D3',
    paperCard: '#FAF7F0',
    ink: '#121212',
    red: '#FF3B30',
    blue: '#1D4ED8',
    yellow: '#FFE600',
    mint: '#00C896',
    white: '#FFFFFF',
    cyberBg: '#0D0B14',
    cyberCyan: '#00F5D4',
    cyberPink: '#FF2A85',
    sprayGreen: '#39FF14',
    sprayOrange: '#FF6B00',
  };

  const POSE_LIBRARY = {
    // -------------------------------------------------------------------------
    // 桌面半身库 HalfBody (H1-H5 原版保留，H6-H14 v4.0 扩充)
    // -------------------------------------------------------------------------
    H1: {
      id: 'H1',
      name: 'Locking 指天',
      style: 'Locking',
      tier: 1,
      framing: 'HalfBody',
      sfx: 'POINT!',
      hint: '左臂斜上指天，右臂叉腰锁腕',
      targetAngles: {
        leftUpperArmToTorso: 143,
        rightUpperArmToTorso: 56,
        leftElbowBend: 166,
        rightElbowBend: 80,
        shoulderTilt: 9,
        headTilt: 0,
      },
      silhouette: {
        head: [0.50, 0.25],
        shoulderL: [0.40, 0.42], shoulderR: [0.60, 0.45],
        elbowL: [0.27, 0.28], wristL: [0.18, 0.12],
        elbowR: [0.73, 0.56], wristR: [0.62, 0.65],
        hipL: [0.43, 0.72], hipR: [0.57, 0.72],
      },
    },
    H2: {
      id: 'H2',
      name: 'Dab 酷盖',
      style: 'Hip-Hop',
      tier: 2,
      framing: 'HalfBody',
      sfx: 'DAB!',
      hint: '左臂斜上拉满，右臂折肘遮脸低头',
      targetAngles: {
        leftUpperArmToTorso: 132,
        rightUpperArmToTorso: 138,
        leftElbowBend: 174,
        rightElbowBend: 55,
        shoulderTilt: 6,
        headTilt: 18,
      },
      silhouette: {
        head: [0.56, 0.30],
        shoulderL: [0.41, 0.44], shoulderR: [0.61, 0.46],
        elbowL: [0.26, 0.32], wristL: [0.12, 0.18],
        elbowR: [0.72, 0.36], wristR: [0.50, 0.31],
        hipL: [0.43, 0.74], hipR: [0.57, 0.74],
      },
    },
    H3: {
      id: 'H3',
      name: '抱臂歪头杀',
      style: 'B-Boy',
      tier: 1,
      framing: 'HalfBody',
      sfx: 'CHILL!',
      hint: '双臂胸前抱紧，自信歪头定格',
      targetAngles: {
        leftUpperArmToTorso: 34,
        rightUpperArmToTorso: 34,
        leftElbowBend: 56,
        rightElbowBend: 60,
        shoulderTilt: 0,
        headTilt: -14,
      },
      silhouette: {
        head: [0.46, 0.25],
        shoulderL: [0.40, 0.43], shoulderR: [0.60, 0.43],
        elbowL: [0.33, 0.58], wristL: [0.56, 0.54],
        elbowR: [0.67, 0.58], wristR: [0.44, 0.57],
        hipL: [0.43, 0.74], hipR: [0.57, 0.74],
      },
    },
    H4: {
      id: 'H4',
      name: 'Tutting 几何手',
      style: 'Tutting',
      tier: 2,
      framing: 'HalfBody',
      sfx: 'LOCK!',
      hint: '双肘呈 90 度一上一下摆出埃及框',
      targetAngles: {
        leftUpperArmToTorso: 96,
        rightUpperArmToTorso: 96,
        leftElbowBend: 90,
        rightElbowBend: 90,
        shoulderTilt: 0,
        headTilt: 0,
      },
      silhouette: {
        head: [0.50, 0.26],
        shoulderL: [0.40, 0.44], shoulderR: [0.60, 0.44],
        elbowL: [0.24, 0.44], wristL: [0.24, 0.22],
        elbowR: [0.76, 0.44], wristR: [0.76, 0.66],
        hipL: [0.43, 0.74], hipR: [0.57, 0.74],
      },
    },
    H5: {
      id: 'H5',
      name: 'DJ 扶耳搓碟',
      style: 'Groove',
      tier: 2,
      framing: 'HalfBody',
      sfx: 'SCRATCH!',
      hint: '左手高扶耳机，右手横伸做搓碟状',
      targetAngles: {
        leftUpperArmToTorso: 122,
        rightUpperArmToTorso: 72,
        leftElbowBend: 59,
        rightElbowBend: 158,
        shoulderTilt: -6,
        headTilt: -10,
      },
      silhouette: {
        head: [0.47, 0.26],
        shoulderL: [0.40, 0.44], shoulderR: [0.60, 0.42],
        elbowL: [0.24, 0.36], wristL: [0.40, 0.26],
        elbowR: [0.74, 0.48], wristR: [0.85, 0.58],
        hipL: [0.43, 0.74], hipR: [0.57, 0.74],
      },
    },
    H6: {
      id: 'H6',
      name: 'Locking 双枪点射',
      style: 'Locking',
      tier: 1,
      framing: 'HalfBody',
      sfx: 'BANG!',
      hint: '双臂对称斜上 45° 伸直指天，气场双枪',
      targetAngles: {
        leftUpperArmToTorso: 136,
        rightUpperArmToTorso: 136,
        leftElbowBend: 174,
        rightElbowBend: 174,
        shoulderTilt: 0,
        headTilt: 0,
      },
      silhouette: {
        head: [0.50, 0.26],
        shoulderL: [0.40, 0.44], shoulderR: [0.60, 0.44],
        elbowL: [0.26, 0.30], wristL: [0.14, 0.16],
        elbowR: [0.74, 0.30], wristR: [0.86, 0.16],
        hipL: [0.43, 0.74], hipR: [0.57, 0.74],
      },
    },
    H7: {
      id: 'H7',
      name: '健美锁臂 Muscle',
      style: 'Locking',
      tier: 1,
      framing: 'HalfBody',
      sfx: 'FLEX!',
      hint: '双上臂平举、双肘 90° 向上握拳定格',
      targetAngles: {
        leftUpperArmToTorso: 92,
        rightUpperArmToTorso: 92,
        leftElbowBend: 88,
        rightElbowBend: 88,
        shoulderTilt: 0,
        headTilt: 0,
      },
      silhouette: {
        head: [0.50, 0.26],
        shoulderL: [0.40, 0.44], shoulderR: [0.60, 0.44],
        elbowL: [0.23, 0.44], wristL: [0.23, 0.22],
        elbowR: [0.77, 0.44], wristR: [0.77, 0.22],
        hipL: [0.43, 0.74], hipR: [0.57, 0.74],
      },
    },
    H8: {
      id: 'H8',
      name: '国王皇冠框',
      style: 'Tutting',
      tier: 2,
      framing: 'HalfBody',
      sfx: 'CROWN!',
      hint: '双肘高展、双腕合围在头顶两侧摆成皇冠框',
      targetAngles: {
        leftUpperArmToTorso: 132,
        rightUpperArmToTorso: 132,
        leftElbowBend: 76,
        rightElbowBend: 76,
        shoulderTilt: 0,
        headTilt: 0,
      },
      silhouette: {
        head: [0.50, 0.29],
        shoulderL: [0.40, 0.46], shoulderR: [0.60, 0.46],
        elbowL: [0.25, 0.33], wristL: [0.39, 0.16],
        elbowR: [0.75, 0.33], wristR: [0.61, 0.16],
        hipL: [0.43, 0.75], hipR: [0.57, 0.75],
      },
    },
    H9: {
      id: 'H9',
      name: '稻草人折肘',
      style: 'Popping',
      tier: 2,
      framing: 'HalfBody',
      sfx: 'SNAP!',
      hint: '双臂一平一折呈机械稻草人直角停顿',
      targetAngles: {
        leftUpperArmToTorso: 92,
        rightUpperArmToTorso: 94,
        leftElbowBend: 170,
        rightElbowBend: 85,
        shoulderTilt: -6,
        headTilt: 14,
      },
      silhouette: {
        head: [0.54, 0.26],
        shoulderL: [0.40, 0.44], shoulderR: [0.60, 0.42],
        elbowL: [0.24, 0.44], wristL: [0.09, 0.44],
        elbowR: [0.77, 0.42], wristR: [0.77, 0.64],
        hipL: [0.43, 0.74], hipR: [0.57, 0.74],
      },
    },
    H10: {
      id: 'H10',
      name: 'Mic Drop 麦霸甩手',
      style: 'Hip-Hop',
      tier: 2,
      framing: 'HalfBody',
      sfx: 'DROP!',
      hint: '右臂高举伸直甩麦，左手叉腰微歪头',
      targetAngles: {
        leftUpperArmToTorso: 54,
        rightUpperArmToTorso: 148,
        leftElbowBend: 82,
        rightElbowBend: 172,
        shoulderTilt: -10,
        headTilt: -12,
      },
      silhouette: {
        head: [0.47, 0.26],
        shoulderL: [0.40, 0.45], shoulderR: [0.60, 0.42],
        elbowL: [0.27, 0.56], wristL: [0.38, 0.66],
        elbowR: [0.71, 0.27], wristR: [0.79, 0.10],
        hipL: [0.43, 0.74], hipR: [0.57, 0.74],
      },
    },
    H11: {
      id: 'H11',
      name: '拉风拽领口',
      style: 'Groove',
      tier: 2,
      framing: 'HalfBody',
      sfx: 'FRESH!',
      hint: '右手提领口近右肩、左臂斜下外撑傲娇歪头',
      targetAngles: {
        leftUpperArmToTorso: 58,
        rightUpperArmToTorso: 72,
        leftElbowBend: 162,
        rightElbowBend: 48,
        shoulderTilt: 8,
        headTilt: -16,
      },
      silhouette: {
        head: [0.45, 0.25],
        shoulderL: [0.40, 0.43], shoulderR: [0.60, 0.46],
        elbowL: [0.26, 0.56], wristL: [0.16, 0.69],
        elbowR: [0.74, 0.51], wristR: [0.58, 0.41],
        hipL: [0.43, 0.74], hipR: [0.57, 0.74],
      },
    },
    H12: {
      id: 'H12',
      name: 'JOJO 霸气斜立',
      style: '整活',
      tier: 3,
      framing: 'HalfBody',
      sfx: 'MENACE!',
      hint: '大幅歪头耸肩，左手护脸半遮、右手斜下大张',
      targetAngles: {
        leftUpperArmToTorso: 124,
        rightUpperArmToTorso: 62,
        leftElbowBend: 52,
        rightElbowBend: 168,
        shoulderTilt: 16,
        headTilt: -22,
      },
      silhouette: {
        head: [0.42, 0.24],
        shoulderL: [0.38, 0.41], shoulderR: [0.58, 0.47],
        elbowL: [0.24, 0.34], wristL: [0.41, 0.24],
        elbowR: [0.72, 0.56], wristR: [0.85, 0.67],
        hipL: [0.44, 0.74], hipR: [0.57, 0.74],
      },
    },
    H13: {
      id: 'H13',
      name: '赛亚人蓄力爆发',
      style: '整活',
      tier: 3,
      framing: 'HalfBody',
      sfx: 'BOOM!',
      hint: '双肘猛向后外拉收腰侧，双拳握紧大幅歪肩',
      targetAngles: {
        leftUpperArmToTorso: 44,
        rightUpperArmToTorso: 44,
        leftElbowBend: 52,
        rightElbowBend: 52,
        shoulderTilt: 0,
        headTilt: 16,
      },
      silhouette: {
        head: [0.54, 0.27],
        shoulderL: [0.40, 0.43], shoulderR: [0.60, 0.43],
        elbowL: [0.27, 0.58], wristL: [0.36, 0.46],
        elbowR: [0.73, 0.58], wristR: [0.64, 0.46],
        hipL: [0.43, 0.74], hipR: [0.57, 0.74],
      },
    },
    H14: {
      id: 'H14',
      name: '惊恐名画呐喊',
      style: '整活',
      tier: 1,
      framing: 'HalfBody',
      sfx: 'WHOA!',
      hint: '双肘外张、双手贴住脸颊两侧做吃惊定格',
      targetAngles: {
        leftUpperArmToTorso: 108,
        rightUpperArmToTorso: 108,
        leftElbowBend: 56,
        rightElbowBend: 56,
        shoulderTilt: 0,
        headTilt: 0,
      },
      silhouette: {
        head: [0.50, 0.26],
        shoulderL: [0.40, 0.44], shoulderR: [0.60, 0.44],
        elbowL: [0.24, 0.40], wristL: [0.40, 0.28],
        elbowR: [0.76, 0.40], wristR: [0.60, 0.28],
        hipL: [0.43, 0.74], hipR: [0.57, 0.74],
      },
    },

    // -------------------------------------------------------------------------
    // 站立全身库 FullBody (F1-F4 原版保留，F5-F10 v4.0 扩充)
    // -------------------------------------------------------------------------
    F1: {
      id: 'F1',
      name: '街头跨步',
      style: 'Hip-Hop',
      tier: 1,
      framing: 'FullBody',
      sfx: 'STEP!',
      hint: '双腿跨步压低重心，左臂冲天右臂斜拉',
      targetAngles: {
        leftUpperArmToTorso: 136,
        rightUpperArmToTorso: 68,
        leftElbowBend: 170,
        rightElbowBend: 156,
        shoulderTilt: 6,
        headTilt: -4,
        leftKneeBend: 155,
        rightKneeBend: 172,
        torsoLean: 4,
      },
      silhouette: {
        head: [0.48, 0.17],
        shoulderL: [0.40, 0.30], shoulderR: [0.58, 0.32],
        elbowL: [0.28, 0.21], wristL: [0.18, 0.11],
        elbowR: [0.70, 0.38], wristR: [0.79, 0.48],
        hipL: [0.44, 0.56], hipR: [0.56, 0.56],
        kneeL: [0.33, 0.72], kneeR: [0.66, 0.74],
        ankleL: [0.29, 0.90], ankleR: [0.73, 0.90],
      },
    },
    F2: {
      id: 'F2',
      name: '单手撑膝',
      style: 'B-Boy',
      tier: 2,
      framing: 'FullBody',
      sfx: 'LOW!',
      hint: '低重心屈膝，左手撑膝右手指天',
      targetAngles: {
        leftUpperArmToTorso: 34,
        rightUpperArmToTorso: 138,
        leftElbowBend: 158,
        rightElbowBend: 174,
        shoulderTilt: -13,
        headTilt: -9,
        leftKneeBend: 140,
        rightKneeBend: 156,
        torsoLean: 8,
      },
      silhouette: {
        head: [0.46, 0.24],
        shoulderL: [0.39, 0.38], shoulderR: [0.57, 0.34],
        elbowL: [0.34, 0.54], wristL: [0.35, 0.68],
        elbowR: [0.68, 0.22], wristR: [0.78, 0.10],
        hipL: [0.45, 0.60], hipR: [0.57, 0.60],
        kneeL: [0.35, 0.72], kneeR: [0.67, 0.75],
        ankleL: [0.34, 0.90], ankleR: [0.70, 0.90],
      },
    },
    F3: {
      id: 'F3',
      name: '倾斜冻结',
      style: 'Groove',
      tier: 2,
      framing: 'FullBody',
      sfx: 'FREEZE!',
      hint: '身体大幅侧倾，双臂拉成斜对角直线',
      targetAngles: {
        leftUpperArmToTorso: 132,
        rightUpperArmToTorso: 48,
        leftElbowBend: 172,
        rightElbowBend: 174,
        shoulderTilt: 19,
        headTilt: -16,
        leftKneeBend: 175,
        rightKneeBend: 172,
        torsoLean: 17,
      },
      silhouette: {
        head: [0.40, 0.19],
        shoulderL: [0.36, 0.32], shoulderR: [0.53, 0.38],
        elbowL: [0.22, 0.26], wristL: [0.11, 0.20],
        elbowR: [0.66, 0.46], wristR: [0.78, 0.54],
        hipL: [0.46, 0.58], hipR: [0.57, 0.58],
        kneeL: [0.41, 0.74], kneeR: [0.64, 0.74],
        ankleL: [0.36, 0.90], ankleR: [0.70, 0.90],
      },
    },
    F4: {
      id: 'F4',
      name: '冠军举手',
      style: 'Hip-Hop',
      tier: 1,
      framing: 'FullBody',
      sfx: 'CHAMP!',
      hint: '扎稳马步，双臂高举 V 字统治 Cypher',
      targetAngles: {
        leftUpperArmToTorso: 144,
        rightUpperArmToTorso: 144,
        leftElbowBend: 172,
        rightElbowBend: 172,
        shoulderTilt: 0,
        headTilt: 0,
        leftKneeBend: 170,
        rightKneeBend: 170,
        torsoLean: 0,
      },
      silhouette: {
        head: [0.50, 0.18],
        shoulderL: [0.41, 0.32], shoulderR: [0.59, 0.32],
        elbowL: [0.30, 0.20], wristL: [0.21, 0.08],
        elbowR: [0.70, 0.20], wristR: [0.79, 0.08],
        hipL: [0.44, 0.57], hipR: [0.56, 0.57],
        kneeL: [0.39, 0.74], kneeR: [0.61, 0.74],
        ankleL: [0.36, 0.90], ankleR: [0.64, 0.90],
      },
    },
    F5: {
      id: 'F5',
      name: 'Toprock 交叉步',
      style: 'B-Boy',
      tier: 2,
      framing: 'FullBody',
      sfx: 'ROCK!',
      hint: '双腿交叉下沉踏步，双臂斜张稳住平衡',
      targetAngles: {
        leftUpperArmToTorso: 86,
        rightUpperArmToTorso: 102,
        leftElbowBend: 162,
        rightElbowBend: 158,
        shoulderTilt: -6,
        headTilt: 10,
        leftKneeBend: 142,
        rightKneeBend: 148,
        torsoLean: 6,
      },
      silhouette: {
        head: [0.52, 0.20],
        shoulderL: [0.41, 0.34], shoulderR: [0.59, 0.32],
        elbowL: [0.25, 0.36], wristL: [0.12, 0.35],
        elbowR: [0.74, 0.30], wristR: [0.87, 0.24],
        hipL: [0.45, 0.58], hipR: [0.56, 0.58],
        kneeL: [0.55, 0.73], kneeR: [0.42, 0.74],
        ankleL: [0.63, 0.90], ankleR: [0.35, 0.90],
      },
    },
    F6: {
      id: 'F6',
      name: '帅气踢腿冻结',
      style: 'B-Boy',
      tier: 3,
      framing: 'FullBody',
      sfx: 'KICK!',
      hint: '单腿支撑站稳、右腿向外高踢，左臂斜上拉满',
      targetAngles: {
        leftUpperArmToTorso: 138,
        rightUpperArmToTorso: 54,
        leftElbowBend: 170,
        rightElbowBend: 145,
        shoulderTilt: 10,
        headTilt: -10,
        leftKneeBend: 164,
        rightKneeBend: 152,
        torsoLean: 12,
      },
      silhouette: {
        head: [0.45, 0.19],
        shoulderL: [0.38, 0.32], shoulderR: [0.56, 0.35],
        elbowL: [0.25, 0.20], wristL: [0.15, 0.10],
        elbowR: [0.68, 0.45], wristR: [0.74, 0.57],
        hipL: [0.43, 0.58], hipR: [0.55, 0.58],
        kneeL: [0.41, 0.74], kneeR: [0.71, 0.65],
        ankleL: [0.38, 0.91], ankleR: [0.84, 0.72],
      },
    },
    F7: {
      id: 'F7',
      name: 'Matrix 极限侧仰',
      style: '整活',
      tier: 3,
      framing: 'FullBody',
      sfx: 'DODGE!',
      hint: '大幅屈膝下沉、上身向左猛倾，双臂张开躲子弹',
      targetAngles: {
        leftUpperArmToTorso: 112,
        rightUpperArmToTorso: 118,
        leftElbowBend: 165,
        rightElbowBend: 165,
        shoulderTilt: 24,
        headTilt: -20,
        leftKneeBend: 122,
        rightKneeBend: 126,
        torsoLean: 24,
      },
      silhouette: {
        head: [0.34, 0.28],
        shoulderL: [0.34, 0.40], shoulderR: [0.51, 0.48],
        elbowL: [0.19, 0.44], wristL: [0.09, 0.48],
        elbowR: [0.66, 0.38], wristR: [0.80, 0.29],
        hipL: [0.46, 0.65], hipR: [0.58, 0.65],
        kneeL: [0.38, 0.76], kneeR: [0.68, 0.76],
        ankleL: [0.41, 0.91], ankleR: [0.66, 0.91],
      },
    },
    F8: {
      id: 'F8',
      name: '马步拉弓射箭',
      style: 'Hip-Hop',
      tier: 2,
      framing: 'FullBody',
      sfx: 'SHOOT!',
      hint: '深蹲宽马步，左臂伸直侧指、右肘高拉到胸肩旁',
      targetAngles: {
        leftUpperArmToTorso: 92,
        rightUpperArmToTorso: 94,
        leftElbowBend: 174,
        rightElbowBend: 48,
        shoulderTilt: 0,
        headTilt: -15,
        leftKneeBend: 128,
        rightKneeBend: 128,
        torsoLean: 2,
      },
      silhouette: {
        head: [0.46, 0.22],
        shoulderL: [0.41, 0.36], shoulderR: [0.59, 0.36],
        elbowL: [0.24, 0.36], wristL: [0.09, 0.36],
        elbowR: [0.76, 0.36], wristR: [0.60, 0.37],
        hipL: [0.43, 0.61], hipR: [0.57, 0.61],
        kneeL: [0.32, 0.73], kneeR: [0.68, 0.73],
        ankleL: [0.33, 0.90], ankleR: [0.67, 0.90],
      },
    },
    F9: {
      id: 'F9',
      name: '单腿金鸡独立',
      style: '整活',
      tier: 3,
      framing: 'FullBody',
      sfx: 'CRANE!',
      hint: '单膝高抬离地，双臂如鹤翼平展定格',
      targetAngles: {
        leftUpperArmToTorso: 108,
        rightUpperArmToTorso: 108,
        leftElbowBend: 168,
        rightElbowBend: 168,
        shoulderTilt: 0,
        headTilt: 0,
        leftKneeBend: 174,
        rightKneeBend: 92,
        torsoLean: 2,
      },
      silhouette: {
        head: [0.50, 0.18],
        shoulderL: [0.41, 0.32], shoulderR: [0.59, 0.32],
        elbowL: [0.24, 0.28], wristL: [0.09, 0.22],
        elbowR: [0.76, 0.28], wristR: [0.91, 0.22],
        hipL: [0.44, 0.57], hipR: [0.56, 0.57],
        kneeL: [0.44, 0.74], kneeR: [0.66, 0.56],
        ankleL: [0.44, 0.91], ankleR: [0.64, 0.72],
      },
    },
    F10: {
      id: 'F10',
      name: '街头大字腾空',
      style: 'Hip-Hop',
      tier: 1,
      framing: 'FullBody',
      sfx: 'FLY!',
      hint: '双脚大步分开、双臂斜上完全张成大 X 字',
      targetAngles: {
        leftUpperArmToTorso: 138,
        rightUpperArmToTorso: 138,
        leftElbowBend: 175,
        rightElbowBend: 175,
        shoulderTilt: 0,
        headTilt: 0,
        leftKneeBend: 174,
        rightKneeBend: 174,
        torsoLean: 0,
      },
      silhouette: {
        head: [0.50, 0.18],
        shoulderL: [0.41, 0.32], shoulderR: [0.59, 0.32],
        elbowL: [0.27, 0.20], wristL: [0.14, 0.09],
        elbowR: [0.73, 0.20], wristR: [0.86, 0.09],
        hipL: [0.44, 0.57], hipR: [0.56, 0.57],
        kneeL: [0.36, 0.74], kneeR: [0.64, 0.74],
        ankleL: [0.29, 0.91], ankleR: [0.71, 0.91],
      },
    },

    // -------------------------------------------------------------------------
    // 双人专属合拍技 DuoExclusive (D1-D6)
    // -------------------------------------------------------------------------
    D1: {
      id: 'D1',
      name: '背靠背双子点射',
      style: 'Duo',
      tier: 2,
      isDuo: true,
      framing: 'HalfBody',
      sfx: 'TWIN!',
      hint: 'P1 朝左斜上指天，P2 朝右斜上指天，合体大 V 翼展！',
      spatialRule: { kind: 'mirrorSpread', minWristDist: 0.45 },
      p1: {
        targetAngles: { leftUpperArmToTorso: 142, rightUpperArmToTorso: 54, leftElbowBend: 170, rightElbowBend: 82, shoulderTilt: 6, headTilt: -10 },
        silhouette: {
          head: [0.48, 0.25], shoulderL: [0.40, 0.42], shoulderR: [0.60, 0.44],
          elbowL: [0.25, 0.28], wristL: [0.13, 0.13], elbowR: [0.72, 0.56], wristR: [0.62, 0.66],
          hipL: [0.43, 0.73], hipR: [0.57, 0.73],
        },
      },
      p2: {
        targetAngles: { leftUpperArmToTorso: 54, rightUpperArmToTorso: 142, leftElbowBend: 82, rightElbowBend: 170, shoulderTilt: -6, headTilt: 10 },
        silhouette: {
          head: [0.52, 0.25], shoulderL: [0.40, 0.44], shoulderR: [0.60, 0.42],
          elbowL: [0.28, 0.56], wristL: [0.38, 0.66], elbowR: [0.75, 0.28], wristR: [0.87, 0.13],
          hipL: [0.43, 0.73], hipR: [0.57, 0.73],
        },
      },
    },
    D2: {
      id: 'D2',
      name: '镜像埃及双框',
      style: 'Duo',
      tier: 2,
      isDuo: true,
      framing: 'HalfBody',
      sfx: 'MATRIX!',
      hint: 'P1 左上右下直角框，P2 镜像左下右上直角框！',
      spatialRule: { kind: 'syncArms' },
      p1: {
        targetAngles: { leftUpperArmToTorso: 94, rightUpperArmToTorso: 94, leftElbowBend: 90, rightElbowBend: 90, shoulderTilt: 0, headTilt: 0 },
        silhouette: {
          head: [0.50, 0.26], shoulderL: [0.40, 0.44], shoulderR: [0.60, 0.44],
          elbowL: [0.24, 0.44], wristL: [0.24, 0.22], elbowR: [0.76, 0.44], wristR: [0.76, 0.66],
          hipL: [0.43, 0.74], hipR: [0.57, 0.74],
        },
      },
      p2: {
        targetAngles: { leftUpperArmToTorso: 94, rightUpperArmToTorso: 94, leftElbowBend: 90, rightElbowBend: 90, shoulderTilt: 0, headTilt: 0 },
        silhouette: {
          head: [0.50, 0.26], shoulderL: [0.40, 0.44], shoulderR: [0.60, 0.44],
          elbowL: [0.24, 0.44], wristL: [0.24, 0.66], elbowR: [0.76, 0.44], wristR: [0.76, 0.22],
          hipL: [0.43, 0.74], hipR: [0.57, 0.74],
        },
      },
    },
    D3: {
      id: 'D3',
      name: '合力搭棚比心',
      style: 'Duo',
      tier: 2,
      isDuo: true,
      framing: 'HalfBody',
      sfx: 'ARCH!',
      hint: '两人内侧手腕向中上方合拢搭出拱门，外侧手叉腰！',
      spatialRule: { kind: 'centerClose', maxInnerWristDist: 0.28 },
      p1: {
        targetAngles: { leftUpperArmToTorso: 54, rightUpperArmToTorso: 140, leftElbowBend: 82, rightElbowBend: 158, shoulderTilt: -6, headTilt: 10 },
        silhouette: {
          head: [0.52, 0.26], shoulderL: [0.40, 0.44], shoulderR: [0.60, 0.42],
          elbowL: [0.27, 0.56], wristL: [0.38, 0.66], elbowR: [0.73, 0.28], wristR: [0.88, 0.16],
          hipL: [0.43, 0.74], hipR: [0.57, 0.74],
        },
      },
      p2: {
        targetAngles: { leftUpperArmToTorso: 140, rightUpperArmToTorso: 54, leftElbowBend: 158, rightElbowBend: 82, shoulderTilt: 6, headTilt: -10 },
        silhouette: {
          head: [0.48, 0.26], shoulderL: [0.40, 0.42], shoulderR: [0.60, 0.44],
          elbowL: [0.27, 0.28], wristL: [0.12, 0.16], elbowR: [0.73, 0.56], wristR: [0.62, 0.66],
          hipL: [0.43, 0.74], hipR: [0.57, 0.74],
        },
      },
    },
    D4: {
      id: 'D4',
      name: '高低位错位 Cypher',
      style: 'Duo',
      tier: 3,
      isDuo: true,
      framing: 'HalfBody',
      sfx: 'LEVELS!',
      hint: 'P1 高举双臂霸气站高，P2 压低身位抱臂酷拽抢镜！',
      spatialRule: { kind: 'heightDiff', minHeadDiff: 0.08 },
      p1: {
        targetAngles: { leftUpperArmToTorso: 144, rightUpperArmToTorso: 144, leftElbowBend: 172, rightElbowBend: 172, shoulderTilt: 0, headTilt: 0 },
        silhouette: {
          head: [0.50, 0.20], shoulderL: [0.40, 0.35], shoulderR: [0.60, 0.35],
          elbowL: [0.28, 0.22], wristL: [0.18, 0.09], elbowR: [0.72, 0.22], wristR: [0.82, 0.09],
          hipL: [0.43, 0.66], hipR: [0.57, 0.66],
        },
      },
      p2: {
        targetAngles: { leftUpperArmToTorso: 36, rightUpperArmToTorso: 36, leftElbowBend: 58, rightElbowBend: 58, shoulderTilt: 0, headTilt: -12 },
        silhouette: {
          head: [0.46, 0.41], shoulderL: [0.40, 0.56], shoulderR: [0.60, 0.56],
          elbowL: [0.33, 0.69], wristL: [0.54, 0.66], elbowR: [0.67, 0.69], wristR: [0.46, 0.67],
          hipL: [0.43, 0.84], hipR: [0.57, 0.84],
        },
      },
    },
    D5: {
      id: 'D5',
      name: '双煞同步抱臂',
      style: 'Duo',
      tier: 1,
      isDuo: true,
      framing: 'HalfBody',
      sfx: 'CREW!',
      hint: '两人同步胸前抱臂，头向外侧傲视歪头杀！',
      spatialRule: { kind: 'syncArms' },
      p1: {
        targetAngles: { leftUpperArmToTorso: 35, rightUpperArmToTorso: 35, leftElbowBend: 58, rightElbowBend: 58, shoulderTilt: 0, headTilt: -16 },
        silhouette: {
          head: [0.45, 0.25], shoulderL: [0.40, 0.43], shoulderR: [0.60, 0.43],
          elbowL: [0.33, 0.58], wristL: [0.56, 0.54], elbowR: [0.67, 0.58], wristR: [0.44, 0.57],
          hipL: [0.43, 0.74], hipR: [0.57, 0.74],
        },
      },
      p2: {
        targetAngles: { leftUpperArmToTorso: 35, rightUpperArmToTorso: 35, leftElbowBend: 58, rightElbowBend: 58, shoulderTilt: 0, headTilt: 16 },
        silhouette: {
          head: [0.55, 0.25], shoulderL: [0.40, 0.43], shoulderR: [0.60, 0.43],
          elbowL: [0.33, 0.58], wristL: [0.56, 0.54], elbowR: [0.67, 0.58], wristR: [0.44, 0.57],
          hipL: [0.43, 0.74], hipR: [0.57, 0.74],
        },
      },
    },
    D6: {
      id: 'D6',
      name: '双人中线碰拳',
      style: 'Duo',
      tier: 2,
      isDuo: true,
      framing: 'HalfBody',
      sfx: 'BUMP!',
      hint: '两人向屏幕正中央平伸内侧臂碰拳，外侧臂斜拉甩开！',
      spatialRule: { kind: 'centerClose', maxInnerWristDist: 0.26 },
      p1: {
        targetAngles: { leftUpperArmToTorso: 62, rightUpperArmToTorso: 92, leftElbowBend: 160, rightElbowBend: 168, shoulderTilt: 0, headTilt: 8 },
        silhouette: {
          head: [0.52, 0.26], shoulderL: [0.40, 0.44], shoulderR: [0.60, 0.44],
          elbowL: [0.27, 0.54], wristL: [0.16, 0.64], elbowR: [0.78, 0.44], wristR: [0.95, 0.44],
          hipL: [0.43, 0.74], hipR: [0.57, 0.74],
        },
      },
      p2: {
        targetAngles: { leftUpperArmToTorso: 92, rightUpperArmToTorso: 62, leftElbowBend: 168, rightElbowBend: 160, shoulderTilt: 0, headTilt: -8 },
        silhouette: {
          head: [0.48, 0.26], shoulderL: [0.40, 0.44], shoulderR: [0.60, 0.44],
          elbowL: [0.22, 0.44], wristL: [0.05, 0.44], elbowR: [0.73, 0.54], wristR: [0.84, 0.64],
          hipL: [0.43, 0.74], hipR: [0.57, 0.74],
        },
      },
    },
  };

  // 为所有 DuoExclusive 提供默认顶层 silhouette 引用（指向 p1，便于缩略图降级）
  for (const id of Object.keys(POSE_LIBRARY)) {
    const p = POSE_LIBRARY[id];
    if (p.isDuo && !p.silhouette) p.silhouette = p.p1.silhouette;
  }

  const HALF_BODY_IDS = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'H9', 'H10', 'H11', 'H12', 'H13', 'H14'];
  const FULL_BODY_IDS = ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10'];
  const DUO_POSE_IDS = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'];

  const FREESTYLE_BOXES = {
    FB1: {
      id: 'FB1',
      name: '极限占地面积',
      shortName: 'MAX SPAN',
      hint: '盲盒命题：双臂张到最宽占满整个画面！',
      sfx: 'WIDE!!',
    },
    FB2: {
      id: 'FB2',
      name: '疯狂歪斜艺术',
      shortName: 'CRAZY ASYM',
      hint: '盲盒命题：一高一低疯狂不对称+大幅歪头！',
      sfx: 'TILT!!',
    },
    FB3: {
      id: 'FB3',
      name: '触碰天花板',
      shortName: 'TOUCH SKY',
      hint: '盲盒命题：双手直冲天灵盖越高越好！',
      sfx: 'SKY!!',
    },
    FB4: {
      id: 'FB4',
      name: '社恐缩成一团',
      shortName: 'TINY SHRINK',
      hint: '盲盒命题：双肘抱紧低头缩肩！越怂分越高！',
      sfx: 'TINY?!',
    },
  };
  const FREESTYLE_BOX_IDS = Object.keys(FREESTYLE_BOXES);

  function getPanelScore(panel) {
    if (!panel || panel.status !== 'Captured' || !panel.score) return 0;
    return Number.isFinite(panel.score.finalScore) ? panel.score.finalScore : 0;
  }

  function pickRandomFreestyleBoxId() {
    return FREESTYLE_BOX_IDS[Math.floor(Math.random() * FREESTYLE_BOX_IDS.length)];
  }

  function parseChallengeHash(rawHash) {
    if (!rawHash || rawHash === '#') return { ok: false, empty: true };
    const cleaned = rawHash.replace(/^#/, '').trim();
    const match = /^b(\d{2,3})-([HFD]\d{1,2})-([HFD]\d{1,2})-([HFD]\d{1,2})-(F|FB[1-4])(?:-g(\d{1,3}))?$/i.exec(cleaned);
    if (!match) return { ok: false, error: { kind: 'MalformedFormat', raw: rawHash } };

    const bpm = Number(match[1]);
    if (bpm < 84 || bpm > 120) return { ok: false, error: { kind: 'BpmOutOfRange', value: bpm } };

    const p1 = match[2].toUpperCase();
    const p2 = match[3].toUpperCase();
    const p3 = match[4].toUpperCase();
    if (!POSE_LIBRARY[p1] || !POSE_LIBRARY[p2] || !POSE_LIBRARY[p3]) {
      return { ok: false, error: { kind: 'UnknownPoseId', poseId: `${p1}/${p2}/${p3}` } };
    }

    const fRaw = match[5].toUpperCase();
    const freestyleBoxId = fRaw === 'F' ? null : fRaw;
    if (freestyleBoxId && !FREESTYLE_BOXES[freestyleBoxId]) {
      return { ok: false, error: { kind: 'UnknownFreestyleBox', id: freestyleBoxId } };
    }

    let ghostScore = null;
    if (match[6] !== undefined) {
      const g = Number(match[6]);
      if (!Number.isFinite(g) || g < 0 || g > 100) {
        return { ok: false, error: { kind: 'GhostOutOfRange', value: g } };
      }
      ghostScore = g;
    }

    const baseFraming = [p1, p2, p3].some((id) => POSE_LIBRARY[id].framing === 'FullBody') ? 'FullBody' : 'HalfBody';
    return {
      ok: true,
      value: {
        bpm,
        framing: baseFraming,
        standardPoses: [p1, p2, p3],
        freestyleBoxId,
        ghostScore,
        rawHash: `#b${bpm}-${p1}-${p2}-${p3}-${freestyleBoxId || 'F'}${ghostScore !== null ? `-g${ghostScore}` : ''}`,
      },
    };
  }

  function encodeChallengeHash(bpm, beatPlan, ghostScore = null) {
    const fId = beatPlan[3]?.freestyleBoxId || 'F';
    const base = `#b${bpm}-${beatPlan[0].targetPoseId}-${beatPlan[1].targetPoseId}-${beatPlan[2].targetPoseId}-${fId}`;
    return Number.isFinite(ghostScore) ? `${base}-g${Math.max(0, Math.min(100, Math.round(ghostScore)))}` : base;
  }

  function shuffleArray(arr) {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function buildBeatPlan(framing, pendingChallenge, isDuoActive = false) {
    if (pendingChallenge) {
      const [p1, p2, p3] = pendingChallenge.standardPoses;
      const rounds = [p1, p2, p3].map((poseId, index) => {
        const tpl = POSE_LIBRARY[poseId];
        return {
          kind: 'Standard',
          index,
          targetPoseId: poseId,
          framing: tpl.framing || 'HalfBody',
          isDuoPose: !!tpl.isDuo,
          soloFallbackForDuo: !!tpl.isDuo && !isDuoActive,
        };
      });
      rounds.push({
        kind: 'Freestyle',
        index: 3,
        freestyleBoxId: pendingChallenge.freestyleBoxId || pickRandomFreestyleBoxId(),
      });
      return rounds;
    }

    const basePool = framing === 'FullBody' ? [...FULL_BODY_IDS] : [...HALF_BODY_IDS];
    const t1 = shuffleArray(basePool.filter((id) => POSE_LIBRARY[id].tier === 1));
    const t2 = shuffleArray(basePool.filter((id) => POSE_LIBRARY[id].tier === 2));
    const t3 = shuffleArray(basePool.filter((id) => POSE_LIBRARY[id].tier === 3));
    const any = shuffleArray(basePool);

    const pickUnique = (preferredList, used) => {
      for (const id of preferredList) {
        if (!used.has(id)) {
          used.add(id);
          return id;
        }
      }
      for (const id of any) {
        if (!used.has(id)) {
          used.add(id);
          return id;
        }
      }
      return basePool[0];
    };

    const used = new Set();
    const r0 = pickUnique(t1, used);
    let r1 = pickUnique(t2, used);
    let r2 = pickUnique(t3, used);

    // 双人模式下第 2 或第 3 拍必出 1 招双人专属合拍技
    if (isDuoActive) {
      const duoShuffled = shuffleArray(DUO_POSE_IDS);
      if (Math.random() < 0.5) r1 = duoShuffled[0];
      else r2 = duoShuffled[0];
    }

    return [r0, r1, r2].map((poseId, index) => {
      const tpl = POSE_LIBRARY[poseId];
      return {
        kind: 'Standard',
        index,
        targetPoseId: poseId,
        framing: tpl.framing || framing,
        isDuoPose: !!tpl.isDuo,
        soloFallbackForDuo: false,
      };
    }).concat([{ kind: 'Freestyle', index: 3, freestyleBoxId: pickRandomFreestyleBoxId() }]);
  }

  // ---------------------------------------------------------------------------
  // 动态毒舌编剧 & 沙雕称号引擎
  // ---------------------------------------------------------------------------
  function buildDynamicZineStory(panels, mode = { kind: 'Solo' }, ghostInfo = null, rerollSeed = 0) {
    const scores = panels.map((p) => getPanelScore(p));
    const avg = scores.reduce((a, b) => a + b, 0) / 4;
    const isDuo = mode?.kind === 'Duo';

    const hasOutOfFrame = panels.some((p) => p.status === 'OutOfFrameGag');
    const duoDropped = panels.some((p) => p.score?.duoDropped);
    const hasLeftRightGap = panels.some(
      (p) => p.score && Number.isFinite(p.score.leftErr) && Number.isFinite(p.score.rightErr) && Math.abs(p.score.leftErr - p.score.rightErr) > 22
    );
    const hasExtremeHeadTilt = panels.some((p) => p.score && Number.isFinite(p.score.headTiltDiff) && p.score.headTiltDiff > 15);
    const fsScore = scores[3] || 0;
    const preAvg = (scores[0] + scores[1] + scores[2]) / 3;
    const freestyleComeback = preAvg < 62 && fsScore >= 82;
    const tinyShrinkWin = panels[3]?.round?.freestyleBoxId === 'FB4' && fsScore >= 78;
    const duoChaosGap = isDuo && panels.some((p) => p.score?.syncRate !== undefined && p.score.syncRate < 56);
    const beatKing = ghostInfo?.beatKing === true;

    const titleBank = [];
    const badgeBank = [];

    if (beatKing) {
      titleBank.push('《踢馆成功！新王登基》', '《擂主连夜注销账号》');
      badgeBank.push('踢馆大魔王 👑', '街头新任擂主');
    }
    if (tinyShrinkWin) {
      titleBank.push('《社恐缩团百分解压王》', '《越怂分越高之谜》');
      badgeBank.push('社恐缩成球冠军', '缩骨功传人');
    }
    if (freestyleComeback) {
      titleBank.push('《前三拍摆烂第四拍封神》', '《绝地翻盘加戏狂魔》');
      badgeBank.push('逆风翻盘戏精', '第4拍战神');
    }
    if (hasOutOfFrame) {
      titleBank.push('《跳到一半人间蒸发》', '《404 舞者未找到》');
      badgeBank.push('瞬移出画大师', '空间折叠怪');
    }
    if (hasLeftRightGap) {
      titleBank.push('《左手战神右手摸鱼》', '《左右脑互搏实录》');
      badgeBank.push('单手统治街头', '半边身子舞王');
    }
    if (isDuo && (duoChaosGap || duoDropped)) {
      titleBank.push('《各跳各的塑料双子星》', '《平行宇宙连麦现场》');
      badgeBank.push('塑料默契搭档', '各飞各的野马');
    } else if (isDuo && avg >= 76) {
      titleBank.push('《灵魂镜像双子星》', '《Cypher 黄金双煞》');
      badgeBank.push('黄金合拍双煞', 'Ctrl+C/V 大师');
    }

    if (avg >= 86) {
      titleBank.push('《工位隐形舞王》', '《节奏焊死在地板上》', '《自带 808 骨感狠人》');
      badgeBank.push('街头定格天花板', '人形节拍器');
    } else if (avg >= 66) {
      titleBank.push('《差点就能出道》', '《野生街头氛围组》', '《卡点全靠第六感》');
      badgeBank.push('野生节奏侠', '气氛组担当');
    } else {
      titleBank.push('《人类驯服四肢实录》', '《广播体操非遗传人》', '《牛顿看了沉默流泪》');
      badgeBank.push('广播体操遗传人', '人体抽象几何');
    }

    const pick = (arr, offset = 0) => arr[Math.abs(rerollSeed + offset) % arr.length];
    const coverTitle = pick(titleBank, 0);
    const badgeTitle = pick(badgeBank, 1);

    const panelCaptions = panels.map((panel, idx) => {
      if (panel.status === 'OutOfFrameGag') {
        return pick([
          '这一拍人直接瞬移出画，摄像头陷入沉思！',
          '闪现失败！镜头里只剩下孤零零的空气…',
          '404 提示：你的舞伴已被重力传送至异次元！',
        ], idx);
      }

      const s = scores[idx];
      if (idx === 3) {
        const boxId = panel.round?.freestyleBoxId || 'FB1';
        const box = FREESTYLE_BOXES[boxId];
        if (boxId === 'FB4') {
          return s >= 78
            ? '社恐缩成一团拿高分！怂出天际的喜剧之王！'
            : '说好缩成一团，结果你比谁都张牙舞爪…';
        }
        if (freestyleComeback) {
          return `前三拍都在热身，第 4 拍「${box?.name || 'Freestyle'}」直接暴力逆转！`;
        }
        if (s >= 84) {
          return pick([
            `盲盒「${box?.name || '加戏'}」满分通关：全场最佳表情包预定！`,
            'FREESTYLE 谢幕：只要放得够开，整条街都是你的！',
          ], rerollSeed + 3);
        }
        return pick([
          `盲盒「${box?.name || '加戏'}」略微收敛，下局建议再疯 10 倍！`,
          '虽然动作保守了点，但气势绝不能输给鼓点！',
        ], rerollSeed + 3);
      }

      const poseName = POSE_LIBRARY[panel.round.targetPoseId]?.name || '招牌定格';
      if (panel.score?.duoDropped) {
        return `「${poseName}」队友突然掉线跑路，独狼硬扛拿下 ${s} 分！`;
      }
      if (panel.score && Number.isFinite(panel.score.leftErr) && Number.isFinite(panel.score.rightErr) && Math.abs(panel.score.leftErr - panel.score.rightErr) > 22) {
        const strongSide = panel.score.leftErr < panel.score.rightErr ? '左臂像战神，右臂在摸鱼' : '右臂很专业，左臂有自己的想法';
        return `「${poseName}」${strongSide}，四肢尚未达成一致！`;
      }
      if (panel.score && Number.isFinite(panel.score.headTiltDiff) && panel.score.headTiltDiff > 16) {
        return `「${poseName}」手摆对了，但头歪得像昨晚刚落枕！`;
      }
      if (s >= 88) {
        return pick([
          `「${poseName}」完美卡点！连领舞教练看了都要递麦拜师！`,
          `「${poseName}」骨骼锁死如钢铁，这拍直接拿去当封面！`,
          `「${poseName}」丝滑卡进 808 心脏，稳得不像人类！`,
        ], idx + rerollSeed);
      }
      if (s >= 68) {
        return pick([
          `「${poseName}」还原度 ${s}%，差一点就触发完美电弧！`,
          `「${poseName}」街头味有了，角度再狠 10° 直接起飞！`,
        ], idx + rerollSeed);
      }
      return pick([
        `「${poseName}」本来想跳街舞，结果跳成了广播体操！`,
        `「${poseName}」脑子学会了，但四肢选择当场自由发挥！`,
      ], idx + rerollSeed);
    });

    return {
      presetIndex: rerollSeed,
      coverTitle,
      badgeTitle,
      panelCaptions,
    };
  }

  Object.assign(BF, {
    COLORS,
    POSE_LIBRARY,
    HALF_BODY_IDS,
    FULL_BODY_IDS,
    DUO_POSE_IDS,
    FREESTYLE_BOXES,
    FREESTYLE_BOX_IDS,
    getPanelScore,
    parseChallengeHash,
    encodeChallengeHash,
    buildBeatPlan,
    buildDynamicZineStory,
  });
})(window);
