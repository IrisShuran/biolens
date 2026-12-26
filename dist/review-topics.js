// Original practice prompts. Each language pair is ordered [中文, English].
export const topics = {
  water: {
    code: '1.1',
    unit: ['生命化学', 'Chemistry of Life'],
    instruction: ['改变两个水分子的取向和间距，观察氢键在什么条件下形成。', 'Change the orientation and separation of two water molecules to see when a hydrogen bond can form.'],
    name: ['水与氢键', 'Water & hydrogen bonds'],
    objective: '1.1.A',
    title: ['水分子怎样相互吸引？', 'What holds water molecules together?'],
    prompt: ['相邻两个水分子之间，哪两个原子能形成氢键？', 'Which atoms on neighboring water molecules can form a hydrogen bond?'],
    choices: [['氧与氧', 'O and O'], ['氢与氧', 'H and O'], ['氢与氢', 'H and H']],
    answer: 1,
    reason: ['一个水分子中带部分正电的氢，与另一个水分子中带部分负电的氧相吸。分子内的 O–H 键是极性共价键。', 'The partially positive H of one molecule attracts the partially negative O of another. The O–H bond within a molecule is polar covalent.'],
    practice: ['汗液怎样带走热量？', 'How does sweating cool the body?'],
    task: ['跑步后，皮肤上的汗液逐渐蒸发。用氢键和能量转移解释皮肤为什么会降温，并预测空气湿度升高会怎样影响降温效果。', 'Sweat evaporates from your skin after a run. Use hydrogen bonds and energy transfer to explain the cooling effect. Predict how higher humidity affects cooling.'],
    criteria: [
      ['水分子进入气相需要能量来克服分子间的氢键作用。', 'Water molecules need energy to overcome hydrogen bonding as they enter the gas phase.'],
      ['蒸发吸收皮肤表面的热量，使皮肤降温。', 'Evaporation draws heat from the skin, lowering its temperature.'],
      ['其他条件相同时，湿度越高，汗液净蒸发越慢，降温越弱。', 'All else equal, higher humidity slows net evaporation and reduces cooling.']
    ],
    concepts: [
      ['氧对共用电子的吸引更强，水分子的弯曲构型使其具有极性。', 'Oxygen attracts shared electrons more strongly. The bent shape gives water a net dipole.'],
      ['氢键使水分子相互内聚，产生表面张力，也有助于水黏附在极性表面。', 'Hydrogen bonds contribute to cohesion, surface tension and adhesion to polar surfaces.'],
      ['高比热容缓冲温度变化，高汽化热使蒸发能带走较多热量。', 'High specific heat buffers temperature changes. High heat of vaporization makes evaporation an effective way to remove heat.']
    ],
    link: ['review.html?topic=osmosis', '继续观察水怎样跨膜移动', 'Explore water movement across membranes']
  },
  size: {
    code: '2.2',
    unit: ['细胞结构', 'Cell structure'],
    instruction: ['保持总体积不变，比较一个大细胞和八个小细胞的交换面积。', 'Keep total volume constant and compare the exchange surface of one large cell with that of eight small cells.'],
    name: ['细胞大小', 'Cell size'],
    objective: '2.2.A',
    title: ['细胞大小如何影响物质交换？', 'How does cell size affect exchange?'],
    prompt: ['把一个边长 2 μm 的立方体换成八个彼此分开、边长 1 μm 的立方体。总表面积如何变化？', 'Replace a 2 μm cube with eight separate cubes, each 1 μm on a side. What happens to their total surface area?'],
    choices: [['减半', 'It halves'], ['不变', 'It stays the same'], ['变为两倍', 'It doubles']],
    answer: 2,
    reason: ['总表面积从 6 × 2² = 24 μm² 增至 8 × 6 × 1² = 48 μm²。总体积仍为 8 μm³，表面积与体积之比从 3 增至 6 μm⁻¹。', 'Total area rises from 6 × 2² = 24 μm² to 8 × 6 × 1² = 48 μm². Total volume stays at 8 μm³, so SA/V rises from 3 to 6 μm⁻¹.'],
    practice: ['小肠为什么需要微绒毛？', 'Why do intestinal cells have microvilli?'],
    task: ['某小肠上皮细胞的微绒毛使吸收面的面积变为原来的两倍，体积几乎不变。解释这对吸收有何好处，并说明为什么葡萄糖吸收速率未必翻倍。', 'Microvilli double the absorptive surface of an intestinal cell with little change in volume. Explain the benefit and why glucose uptake might not double.'],
    criteria: [
      ['微绒毛使单位细胞体积对应的吸收面积增大。', 'Microvilli increase the absorptive area per unit of cell volume.'],
      ['更大的膜面积可以容纳更多转运蛋白，增加潜在的吸收能力。', 'More membrane area can accommodate more transport proteins, increasing potential uptake.'],
      ['实际速率还受转运蛋白数量、底物供应或驱动运输的离子梯度等因素限制。', 'Actual uptake can be limited by transporter number, substrate availability or the driving ion gradient.']
    ],
    concepts: [
      ['立方体的表面积为 6s²，体积为 s³，因此 SA/V = 6/s。', 'For a cube, area is 6s² and volume is s³, so SA/V = 6/s.'],
      ['形状不变时，线性尺寸加倍，面积变为四倍，体积变为八倍。', 'For a fixed shape, doubling every length multiplies area by four and volume by eight.'],
      ['细胞越大，每单位体积可供交换的膜面积通常越小。膜褶皱能增加交换面积。', 'Larger cells of similar shape have less membrane area per unit volume. Folds increase the available area.']
    ],
    link: ['membrane.html', '查看细胞膜的结构', 'Explore membrane structure']
  },
  osmosis: {
    code: '2.7',
    unit: ['物质跨膜', 'Membrane transport'],
    instruction: ['改变蔗糖浓度和膨压，比较动物细胞与植物细胞的吸水和失水。', 'Vary sucrose concentration and turgor to compare water movement in animal and plant cells.'],
    name: ['渗透与水势', 'Osmosis & water potential'],
    objective: '2.7.A · 2.7.B',
    title: ['水会向哪一侧净移动？', 'Which way will water move?'],
    prompt: ['动物细胞内外蔗糖浓度分别为 0.30 M 和 0.10 M。两侧等压，膜只允许水通过。水起初怎样移动？', 'An animal cell has 0.30 M sucrose inside and 0.10 M outside. Pressure is equal and only water can cross. What is the initial net flow?'],
    choices: [['净流入', 'Into the cell'], ['无净移动', 'No net flow'], ['净流出', 'Out of the cell']],
    answer: 0,
    reason: ['两侧等压时，胞内蔗糖浓度更高，水势更低。水从外液净流入细胞。', 'At equal pressures, the higher sucrose concentration inside gives the cell a lower water potential. Water moves inward overall.'],
    practice: ['多大膨压能使水势平衡？', 'What turgor pressure balances water potential?'],
    task: ['25 °C 时，植物细胞内外蔗糖浓度分别为 0.30 M 和 0.10 M，外液压强势为 0。求此时使水无净移动的胞内膨压。取 i = 1，R = 0.0831 L·bar/(mol·K)，T = 298 K。', 'At 25 °C, a plant cell has 0.30 M sucrose inside and 0.10 M outside. External pressure potential is zero. Find the turgor pressure needed for zero net flow at these concentrations. Use i = 1, R = 0.0831 L·bar/(mol·K) and T = 298 K.'],
    criteria: [
      ['用 Ψs = −iCRT 算出内外溶质势分别约为 −7.43 bar 和 −2.48 bar。', 'Using Ψs = −iCRT gives solute potentials of about −7.43 bar inside and −2.48 bar outside.'],
      ['平衡时内外水势相等，因此 −7.43 + Ψp ≈ −2.48，单位为 bar。', 'Equal water potentials require −7.43 + Ψp ≈ −2.48, in bar.'],
      ['胞内膨压约为 +4.95 bar。此时水仍可双向移动。', 'Turgor pressure is about +4.95 bar. Water still moves in both directions.']
    ],
    concepts: [
      ['水势 Ψ = Ψs + Ψp。水由较高水势处净流向较低水势处。', 'Water potential is Ψ = Ψs + Ψp. Net movement is from higher to lower water potential.'],
      ['比较张性要看膜两侧不能自由透过膜的溶质浓度。判断水的净移动方向时，要比较包含压强势在内的总水势。', 'Compare the concentrations of nonpenetrating solutes across the membrane to assess tonicity. To predict net water movement, compare total water potential, including pressure potential.'],
      ['植物细胞的膨压可抵消吸水趋势。持续失水可导致质壁分离。', 'Turgor can balance the tendency to take up water. Continued water loss can cause plasmolysis.']
    ],
    link: ['passive.html', '比较扩散与动态平衡', 'Explore diffusion and dynamic equilibrium']
  },
  pump: {
    code: '2.8',
    unit: ['主动运输', 'Active transport'],
    instruction: ['追踪一轮离子运输，再停止供应 ATP，观察浓度梯度的变化。', 'Follow one pump cycle, then stop the ATP supply and observe how the gradients change.'],
    name: ['钠钾泵', 'Sodium–potassium pump'],
    objective: '2.8.A',
    title: ['钠钾泵怎样维持离子梯度？', 'How does the pump maintain ion gradients?'],
    prompt: ['停止供应 ATP，Na⁺ 和 K⁺ 漏通道仍开放。若无其他主动运输补偿，两种离子的浓度梯度会怎样变化？', 'ATP supply stops while Na⁺ and K⁺ leak channels remain open. With no other active transport to compensate, what happens to the concentration gradients?'],
    choices: [['立即消失', 'Vanish instantly'], ['逐渐减弱', 'Gradually weaken'], ['保持不变', 'Stay constant']],
    answer: 1,
    reason: ['泵无法持续运转，离子仍可沿各自的电化学梯度通过漏通道。原有浓度差需要时间才会减小。', 'The pump cannot keep cycling. Ions still leak down their electrochemical gradients, so the concentration differences decline over time.'],
    practice: ['十轮运输后，电荷去了哪里？', 'Where does charge move in ten cycles?'],
    task: ['只考虑一个钠钾泵连续完成的 10 轮运输。计算消耗的 ATP 数、两种离子的运输数量与方向，以及净转移的电荷。', 'Consider one sodium–potassium pump completing 10 cycles in isolation. Calculate ATP use, the number and direction of each ion transported, and the net charge transferred.'],
    criteria: [
      ['每轮水解 1 个 ATP，10 轮共水解 10 个 ATP。', 'One ATP is hydrolyzed per cycle, for a total of 10 ATP.'],
      ['每轮移出 3 个 Na⁺、移入 2 个 K⁺，共移出 30 个 Na⁺、移入 20 个 K⁺。', 'Each cycle moves 3 Na⁺ out and 2 K⁺ in, totaling 30 Na⁺ out and 20 K⁺ in.'],
      ['两种离子都带一个单位正电荷。净移出 30 − 20 = 10 个单位正电荷。', 'Each ion carries one positive elementary charge. The net outward transfer is 30 − 20 = 10 positive elementary charges.']
    ],
    concepts: [
      ['钠钾泵利用 ATP 水解提供的能量进行主动运输。', 'The sodium–potassium pump uses energy from ATP hydrolysis for active transport.'],
      ['磷酸化和去磷酸化改变泵的构象，使离子结合位点交替朝向膜的两侧。', 'Phosphorylation and dephosphorylation change the pump’s shape, exposing binding sites to alternate sides.'],
      ['每轮净移出一个正电荷。泵和离子通道共同影响膜电位。', 'One positive charge moves out overall per cycle. Both the pump and ion channels influence membrane potential.']
    ],
    link: ['index.html#atp', '追踪 ATP 的合成', 'Explore ATP synthesis']
  }
};
