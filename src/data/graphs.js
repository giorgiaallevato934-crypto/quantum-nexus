// ==========================================
// 核心图谱配置树 (引入空间坐标架构 Plan B)
// ==========================================
const PREDEFINED_GRAPHS = {
  '天体物理': {
    isSpatial: true, axes: { x: '质量 (Mass)', y: '温度 (Temperature)', z: '时空扭曲 (Distortion)' },
    nodes: [
      { id: 'pre_1', zh: '黑洞', en: 'Black Hole', depth: 0, val: [95, -80, 100], visualType: 'spline', splineUrl: "https://my.spline.design/blackhole-9vLw6SW9poYD8JRSb5tatWap/", children: [{id:'pre_1_1', zh:'事件视界', en:'Event Horizon', val: [80, -90, 90]}, {id:'pre_1_2', zh:'奇点', en:'Singularity', val: [100, -100, 100]}, {id:'pre_1_3', zh:'吸积盘', en:'Accretion Disk', val: [70, 95, 80]}]},
      { id: 'pre_2', zh: '中子星', en: 'Neutron Star', depth: 0, val: [60, 80, 70], visualType: 'parallax', children: [{id:'pre_2_1', zh:'脉冲星', en:'Pulsar', val: [55, 90, 75]}, {id:'pre_2_2', zh:'磁星', en:'Magnetar', val: [65, 85, 75]}, {id:'pre_2_3', zh:'简并态物质', en:'Degenerate Matter', val: [50, 40, 60]}]},
      { id: 'pre_3', zh: '戴森球', en: 'Dyson Sphere', depth: 0, val: [40, 50, -20], visualType: 'parallax', children: [{id:'pre_3_1', zh:'卡尔达肖夫指数', en:'Kardashev Scale', val: [0, 0, -50]}, {id:'pre_3_2', zh:'恒星能量', en:'Stellar Energy', val: [20, 80, 0]}, {id:'pre_3_3', zh:'巨型结构', en:'Megastructure', val: [50, -10, -30]}]}
    ]
  },
  '量子力学': {
    isSpatial: true, axes: { x: '微观尺度 (Micro-Scale)', y: '能量态 (Energy State)', z: '不确定性 (Uncertainty)' },
    nodes: [
      { id: 'pre_4', zh: '量子纠缠', en: 'Quantum Entanglement', depth: 0, val: [-80, 50, 90], visualType: 'particles', children: [{id:'pre_4_1', zh:'贝尔定理', en:'Bell\'s Theorem', val: [-70, 40, 80]}, {id:'pre_4_2', zh:'幽灵般的超距作用', en:'Spooky Action', val: [-90, 60, 100]}, {id:'pre_4_3', zh:'量子比特', en:'Qubit', val: [-60, 30, 70]}] },
      { id: 'pre_5', zh: '薛定谔的猫', en: 'Schrödinger\'s Cat', depth: 0, val: [0, 50, 95], visualType: 'parallax', children: [{id:'pre_5_1', zh:'态叠加', en:'Superposition', val: [-10, 40, 85]}, {id:'pre_5_2', zh:'波函数坍缩', en:'Wavefunction Collapse', val: [-5, 80, 90]}, {id:'pre_5_3', zh:'多世界诠释', en:'Many-Worlds', val: [20, 60, 100]}] },
      { id: 'pre_6', zh: '海森堡不确定性', en: 'Uncertainty Principle', depth: 0, val: [-40, 70, 100], visualType: 'code', children: [{id:'pre_6_1', zh:'动量', en:'Momentum', val: [-30, 60, 50]}, {id:'pre_6_2', zh:'位置', en:'Position', val: [-50, 20, 50]}, {id:'pre_6_3', zh:'零点能量', en:'Zero-point Energy', val: [-60, 90, 80]}] }
    ]
  },
  '神经科学': {
    isSpatial: true, axes: { x: '生物尺度 (Bio-Scale)', y: '活跃度 (Activity)', z: '认知复杂度 (Cognitive Complexity)' },
    nodes: [
      { id: 'pre_7', zh: '突触', en: 'Synapse', depth: 0, val: [-50, 80, 40], visualType: 'spline', splineUrl: "https://my.spline.design/synapses-9fh8KDn9y82WAOZslGUY7J3J/", children: [{id:'pre_7_1', zh:'神经递质', en:'Neurotransmitter', val: [-60, 70, 30]}, {id:'pre_7_2', zh:'动作电位', en:'Action Potential', val: [-40, 95, 50]}, {id:'pre_7_3', zh:'受体', en:'Receptor', val: [-55, 50, 35]}] },
      { id: 'pre_8', zh: '多巴胺', en: 'Dopamine', depth: 0, val: [-60, 85, 60], visualType: 'parallax', children: [{id:'pre_8_1', zh:'奖赏回路', en:'Reward Circuit', val: [10, 90, 75]}, {id:'pre_8_2', zh:'成瘾', en:'Addiction', val: [20, 80, 80]}, {id:'pre_8_3', zh:'运动控制', en:'Motor Control', val: [30, 70, 65]}] },
      { id: 'pre_9', zh: '脑机接口', en: 'Brain-Computer Interface', depth: 0, val: [50, 60, 90], visualType: 'code', children: [{id:'pre_9_1', zh:'脑电图', en:'EEG', val: [40, 50, 70]}, {id:'pre_9_2', zh:'神经织网', en:'Neural Lace', val: [60, 70, 95]}, {id:'pre_9_3', zh:'运动皮层', en:'Motor Cortex', val: [30, 85, 80]}] }
    ]
  },
  '深海生态': {
    isSpatial: true, axes: { x: '深度压力 (Depth Pressure)', y: '极端温度 (Extreme Temp)', z: '化能合成 (Chemosynthesis)' },
    nodes: [
      { id: 'pre_10', zh: '热液喷口', en: 'Hydrothermal Vent', depth: 0, val: [90, 95, 100], visualType: 'parallax', children: [{id:'pre_10_1', zh:'化能合成', en:'Chemosynthesis', val: [80, 70, 100]}, {id:'pre_10_2', zh:'黑烟囱', en:'Black Smoker', val: [95, 100, 90]}, {id:'pre_10_3', zh:'极端微生物', en:'Extremophile', val: [85, 90, 95]}] },
      { id: 'pre_11', zh: '盲眼虾', en: 'Blind Shrimp', depth: 0, val: [80, 60, 80], visualType: 'parallax', children: [{id:'pre_11_1', zh:'背部光受体', en:'Dorsal Eye', val: [70, 50, 60]}, {id:'pre_11_2', zh:'共生细菌', en:'Symbiotic Bacteria', val: [85, 75, 90]}, {id:'pre_11_3', zh:'深海适应', en:'Deep-sea Adaptation', val: [90, 40, 70]}] },
      { id: 'pre_12', zh: '大王乌贼', en: 'Giant Squid', depth: 0, val: [60, -20, 20], visualType: 'parallax', children: [{id:'pre_12_1', zh:'触手', en:'Tentacle', val: [50, -10, 10]}, {id:'pre_12_2', zh:'深海巨人症', en:'Deep-sea Gigantism', val: [70, -30, 30]}, {id:'pre_12_3', zh:'生物发光', en:'Bioluminescence', val: [65, 10, 40]}] }
    ]
  },
  '人工智能': {
    isSpatial: true, axes: { x: '算力消耗 (Compute)', y: '自主性 (Autonomy)', z: '通用泛化力 (Generalization)' },
    nodes: [
      { id: 'pre_13', zh: '神经网络', en: 'Neural Network', depth: 0, val: [40, 30, 50], visualType: 'code', children: [{id:'pre_13_1', zh:'感知机', en:'Perceptron', val: [10, 10, 20]}, {id:'pre_13_2', zh:'隐藏层', en:'Hidden Layer', val: [30, 20, 40]}, {id:'pre_13_3', zh:'反向传播', en:'Backpropagation', val: [50, 40, 60]}] },
      { id: 'pre_14', zh: '深度学习', en: 'Deep Learning', depth: 0, val: [70, 50, 70], visualType: 'code', children: [{id:'pre_14_1', zh:'大语言模型', en:'LLM', val: [90, 80, 85]}, {id:'pre_14_2', zh:'卷积', en:'Convolution', val: [60, 40, 60]}, {id:'pre_14_3', zh:'梯度下降', en:'Gradient Descent', val: [50, 30, 50]}] },
      { id: 'pre_15', zh: '图灵测试', en: 'Turing Test', depth: 0, val: [20, 60, 80], visualType: 'code', children: [{id:'pre_15_1', zh:'模仿游戏', en:'Imitation Game', val: [10, 50, 70]}, {id:'pre_15_2', zh:'通用人工智能', en:'AGI', val: [100, 100, 100]}, {id:'pre_15_3', zh:'中文房间', en:'Chinese Room', val: [30, 40, 90]}] }
    ]
  },
  '航天技术': {
    isSpatial: true, axes: { x: '逃逸速度 (Velocity)', y: '能量密度 (Energy Density)', z: '工程可行性 (Feasibility)' },
    nodes: [
      { id: 'pre_16', zh: '曲率引擎', en: 'Warp Drive', depth: 0, val: [100, 100, -90], visualType: 'particles', children: [{id:'pre_16_1', zh:'阿库别瑞度规', en:'Alcubierre Metric', val: [90, 90, -80]}, {id:'pre_16_2', zh:'时空扭曲', en:'Spacetime Distortion', val: [100, 95, -95]}, {id:'pre_16_3', zh:'负能量', en:'Negative Energy', val: [80, 100, -100]}] },
      { id: 'pre_17', zh: '离子推进', en: 'Ion Propulsion', depth: 0, val: [60, 40, 80], visualType: 'parallax', children: [{id:'pre_17_1', zh:'比冲', en:'Specific Impulse', val: [50, 30, 70]}, {id:'pre_17_2', zh:'静电场', en:'Electrostatic Field', val: [40, 50, 85]}, {id:'pre_17_3', zh:'氙气工质', en:'Xenon Propellant', val: [45, 20, 90]}] },
      { id: 'pre_18', zh: '太空电梯', en: 'Space Elevator', depth: 0, val: [30, 20, -20], visualType: 'parallax', children: [{id:'pre_18_1', zh:'碳纳米管系绳', en:'Carbon Nanotube Tether', val: [20, 10, -30]}, {id:'pre_18_2', zh:'地球同步轨道', en:'Geostationary Orbit', val: [40, 10, 60]}, {id:'pre_18_3', zh:'配重', en:'Counterweight', val: [35, 5, 50]}] }
    ]
  },
  '地球动力': {
    isSpatial: true, axes: { x: '地壳深度 (Crust Depth)', y: '热能释出 (Thermal Release)', z: '磁场影响 (Magnetic)' },
    nodes: [
      { id: 'pre_19', zh: '板块构造', en: 'Plate Tectonics', depth: 0, val: [40, 50, 20], visualType: 'parallax', children: [{id:'pre_19_1', zh:'大陆漂移', en:'Continental Drift', val: [20, 30, 10]}, {id:'pre_19_2', zh:'隐没带', en:'Subduction Zone', val: [60, 70, 30]}, {id:'pre_19_3', zh:'地幔对流', en:'Mantle Convection', val: [80, 90, 40]}] },
      { id: 'pre_20', zh: '极光', en: 'Aurora', depth: 0, val: [-100, 40, 100], visualType: 'parallax', children: [{id:'pre_20_1', zh:'太阳风', en:'Solar Wind', val: [-100, 80, 90]}, {id:'pre_20_2', zh:'磁层', en:'Magnetosphere', val: [-80, 20, 95]}, {id:'pre_20_3', zh:'电离', en:'Ionization', val: [-90, 60, 80]}] },
      { id: 'pre_21', zh: '地磁翻转', en: 'Geomagnetic Reversal', depth: 0, val: [90, 50, 100], visualType: 'parallax', children: [{id:'pre_21_1', zh:'古地磁学', en:'Paleomagnetism', val: [30, 10, 70]}, {id:'pre_21_2', zh:'发电机理论', en:'Dynamo Theory', val: [100, 80, 90]}, {id:'pre_21_3', zh:'极移', en:'Polar Wander', val: [50, 30, 85]}] }
    ]
  },
  '尖端材料': {
    isSpatial: true, axes: { x: '微观维度 (Micro-Dims)', y: '拉伸强度 (Tensile Strength)', z: '导电性 (Conductivity)' },
    nodes: [
      { id: 'pre_22', zh: '石墨烯', en: 'Graphene', depth: 0, val: [-90, 90, 95], visualType: 'parallax', children: [{id:'pre_22_1', zh:'二维材料', en:'2D Material', val: [-100, 80, 80]}, {id:'pre_22_2', zh:'狄拉克锥', en:'Dirac Cone', val: [-95, 70, 90]}, {id:'pre_22_3', zh:'高导电性', en:'High Conductivity', val: [-80, 50, 100]}] },
      { id: 'pre_23', zh: '超导体', en: 'Superconductor', depth: 0, val: [-50, 40, 100], visualType: 'parallax', children: [{id:'pre_23_1', zh:'迈斯纳效应', en:'Meissner Effect', val: [-40, 30, 95]}, {id:'pre_23_2', zh:'库珀对', en:'Cooper Pair', val: [-60, 50, 90]}, {id:'pre_23_3', zh:'临界温度', en:'Critical Temperature', val: [-30, 80, 80]}] },
      { id: 'pre_24', zh: '碳纳米管', en: 'Carbon Nanotube', depth: 0, val: [-80, 100, 85], visualType: 'parallax', children: [{id:'pre_24_1', zh:'富勒烯', en:'Fullerene', val: [-85, 60, 60]}, {id:'pre_24_2', zh:'拉伸强度', en:'Tensile Strength', val: [-70, 100, 50]}, {id:'pre_24_3', zh:'手性', en:'Chirality', val: [-75, 70, 70]}] }
    ]
  },
  '密码防御': {
    isSpatial: true, axes: { x: '计算复杂性 (Complexity)', y: '去中心化程度 (Decentralization)', z: '历史演进 (Timeline)' },
    nodes: [
      { id: 'pre_25', zh: '非对称加密', en: 'Asymmetric Encryption', depth: 0, val: [70, 40, 50], visualType: 'code', children: [{id:'pre_25_1', zh:'公钥', en:'Public Key', val: [60, 50, 40]}, {id:'pre_25_2', zh:'私钥', en:'Private Key', val: [65, 30, 45]}, {id:'pre_25_3', zh:'RSA算法', en:'RSA Algorithm', val: [80, 20, 60]}] },
      { id: 'pre_26', zh: '区块链', en: 'Blockchain', depth: 0, val: [90, 100, 90], visualType: 'code', children: [{id:'pre_26_1', zh:'分布式账本', en:'Distributed Ledger', val: [80, 100, 85]}, {id:'pre_26_2', zh:'哈希函数', en:'Hash Function', val: [70, 60, 70]}, {id:'pre_26_3', zh:'共识机制', en:'Consensus Mechanism', val: [85, 95, 80]}] },
      { id: 'pre_27', zh: '恩尼格玛机', en: 'Enigma Machine', depth: 0, val: [40, -80, -90], visualType: 'parallax', children: [{id:'pre_27_1', zh:'转子', en:'Rotor', val: [30, -70, -95]}, {id:'pre_27_2', zh:'接线板', en:'Plugboard', val: [35, -60, -85]}, {id:'pre_27_3', zh:'布莱切利园', en:'Bletchley Park', val: [50, -50, -80]}] }
    ]
  },
  '人类起源': {
    isSpatial: true, axes: { x: '时间溯源 (Time Before)', y: '文明复杂度 (Civ Complexity)', z: '神秘色彩 (Mythological)' },
    nodes: [
      { id: 'pre_28', zh: '苏美尔文明', en: 'Sumerian Civilization', depth: 0, val: [60, 60, 40], visualType: 'parallax', children: [{id:'pre_28_1', zh:'楔形文字', en:'Cuneiform', val: [55, 70, 30]}, {id:'pre_28_2', zh:'吉尔伽美什', en:'Gilgamesh', val: [65, 50, 80]}, {id:'pre_28_3', zh:'美索不达米亚', en:'Mesopotamia', val: [50, 60, 20]}] },
      { id: 'pre_29', zh: '智人进化', en: 'Homo Sapiens Evolution', depth: 0, val: [90, 30, 10], visualType: 'parallax', children: [{id:'pre_29_1', zh:'南方古猿', en:'Australopithecus', val: [100, 10, 20]}, {id:'pre_29_2', zh:'线粒体夏娃', en:'Mitochondrial Eve', val: [85, 20, 40]}, {id:'pre_29_3', zh:'认知革命', en:'Cognitive Revolution', val: [70, 50, 50]}] },
      { id: 'pre_30', zh: '玛雅文明', en: 'Maya Civilization', depth: 0, val: [30, 70, 70], visualType: 'parallax', children: [{id:'pre_30_1', zh:'长纪历', en:'Long Count Calendar', val: [25, 80, 60]}, {id:'pre_30_2', zh:'奇琴伊察', en:'Chichen Itza', val: [20, 65, 50]}, {id:'pre_30_3', zh:'象形文字', en:'Hieroglyphics', val: [35, 60, 40]}] }
    ]
  },
  '赛博控制': {
    isSpatial: true, axes: { x: '人机融合度 (Integration)', y: '虚拟现实化 (Virtualization)', z: '伦理争议性 (Ethical Controversy)' },
    nodes: [
      { id: 'pre_31', zh: '仿生义体', en: 'Bionic Prosthetics', depth: 0, val: [80, 20, 60], visualType: 'parallax', children: [{id:'pre_31_1', zh:'神经反馈', en:'Neural Feedback', val: [90, 30, 50]}, {id:'pre_31_2', zh:'外骨骼', en:'Exoskeleton', val: [60, 10, 40]}, {id:'pre_31_3', zh:'肌电控制', en:'Myoelectric Control', val: [70, 20, 30]}] },
      { id: 'pre_32', zh: '赛博空间', en: 'Cyberspace', depth: 0, val: [40, 100, 70], visualType: 'code', children: [{id:'pre_32_1', zh:'虚拟现实', en:'Virtual Reality', val: [50, 90, 60]}, {id:'pre_32_2', zh:'矩阵', en:'The Matrix', val: [60, 100, 90]}, {id:'pre_32_3', zh:'感官剥夺', en:'Sensory Deprivation', val: [30, 80, 85]}] },
      { id: 'pre_33', zh: '技术奇点', en: 'Technological Singularity', depth: 0, val: [100, 100, 100], visualType: 'particles', children: [{id:'pre_33_1', zh:'智能爆炸', en:'Intelligence Explosion', val: [95, 90, 95]}, {id:'pre_33_2', zh:'后人类', en:'Posthuman', val: [100, 80, 90]}, {id:'pre_33_3', zh:'意识上传', en:'Mind Uploading', val: [100, 100, 95]}] }
    ]
  }
};

export { PREDEFINED_GRAPHS };
