from typing import Any, Dict, List


BODY_SYSTEMS: List[Dict[str, Any]] = [
    {
        "id": "cardiovascular",
        "name": "Cardiovascular System",
        "accent": "red",
        "basic_function": (
            "Circulates blood throughout the body to deliver oxygen, nutrients, and hormones "
            "while removing metabolic byproducts and assisting temperature regulation."
        ),
        "related_lifestyle_factors": [
            "Aerobic and vigorous physical activity",
            "Daily step count and active minutes",
            "Prolonged sedentary sitting time",
            "Sleep duration and perceived sleep quality",
            "Perceived stress levels and hydration",
        ],
        "educational_explanation": (
            "During physical movement, cardiac output increases to supply working tissues with "
            "oxygenated blood. Consistent moderate-to-vigorous activity is widely associated in "
            "exercise physiology with improved vascular responsiveness and endurance capacity. "
            "Extended sitting can slow peripheral venous return, whereas breaking up sitting "
            "periods with light movement supports circulation."
        ),
        "related_body_regions": ["chest_thorax", "upper_limbs", "lower_limbs", "head_brain"],
    },
    {
        "id": "respiratory",
        "name": "Respiratory System",
        "accent": "cyan",
        "basic_function": (
            "Facilitates gas exchange by bringing oxygen into the bloodstream and expelling "
            "carbon dioxide to maintain acid-base balance."
        ),
        "related_lifestyle_factors": [
            "Physical activity intensity and endurance duration",
            "Active minutes and daily steps",
            "Postural habits during sitting",
            "Stress levels affecting breathing patterns",
        ],
        "educational_explanation": (
            "Ventilation rate and tidal volume scale dynamically with physical exertion to match "
            "muscular oxygen demand. Aerobic activities train respiratory muscle endurance and "
            "oxygen-delivery efficiency. High acute stress often coincides with shallower thoracic "
            "breathing, while slumped posture can restrict diaphragmatic movement."
        ),
        "related_body_regions": ["chest_thorax", "neck_shoulders"],
    },
    {
        "id": "digestive",
        "name": "Digestive System",
        "accent": "cyan",
        "basic_function": (
            "Breaks down consumed foods into absorbable macronutrients, micronutrients, and "
            "water while supporting gut motility and energy regulation."
        ),
        "related_lifestyle_factors": [
            "Meal timing, portion size, and food composition",
            "Calories, protein, carbohydrates, and dietary fat",
            "Daily hydration volume",
            "Light post-meal movement and daily steps",
            "Stress levels and sleep consistency",
        ],
        "educational_explanation": (
            "Digestion and nutrient absorption rely on coordinated smooth-muscle motility, "
            "enzyme secretion, and adequate hydration. Balanced meals distribute energy steadily "
            "across the day, while fluid intake supports luminal transit. Light walking assists "
            "gastrointestinal motility, whereas elevated stress can alter gut-brain signaling."
        ),
        "related_body_regions": ["abdomen_core"],
    },
    {
        "id": "nervous",
        "name": "Nervous System",
        "accent": "red",
        "basic_function": (
            "Coordinates sensory perception, cognitive focus, motor control, autonomic balance, "
            "and stress responses across all organ systems."
        ),
        "related_lifestyle_factors": [
            "Sleep duration and self-reported sleep quality",
            "Perceived stress level, focus level, and mood",
            "Physical activity and movement breaks",
            "Hydration and steady nutrient availability",
        ],
        "educational_explanation": (
            "The central and autonomic nervous systems integrate sleep-wake cycles, cognitive "
            "load, and physical exertion. Sufficient restorative sleep supports memory "
            "consolidation, reaction speed, and emotional regulation. Regular movement helps "
            "modulate autonomic stress arousal."
        ),
        "related_body_regions": ["head_brain", "spine_back", "neck_shoulders"],
    },
    {
        "id": "musculoskeletal",
        "name": "Musculoskeletal System",
        "accent": "red",
        "basic_function": (
            "Combines bones, joints, tendons, and skeletal muscles to produce movement, "
            "maintain posture, protect vital organs, and drive mechanical loading."
        ),
        "related_lifestyle_factors": [
            "Weight-bearing and resistance physical activity",
            "Daily protein intake and total energy availability",
            "Daily step volume and prolonged sitting posture",
            "Sleep duration for neuromuscular and tissue recovery",
        ],
        "educational_explanation": (
            "Muscle fibers adapt to loading through protein turnover and neuromuscular recruitment, "
            "while bone tissue responds to cyclical mechanical strain through remodeling. Adequate "
            "dietary protein and sleep support repair, whereas prolonged static sitting increases "
            "postural stiffness and reduces lower-limb muscle engagement."
        ),
        "related_body_regions": [
            "spine_back",
            "upper_limbs",
            "hands",
            "lower_limbs",
            "feet",
            "neck_shoulders",
        ],
    },
    {
        "id": "endocrine",
        "name": "Endocrine System",
        "accent": "cyan",
        "basic_function": (
            "Regulates metabolism, circadian rhythms, energy balance, stress signaling, and "
            "tissue recovery through hormone secretion."
        ),
        "related_lifestyle_factors": [
            "Sleep duration and circadian timing consistency",
            "Meal timing and macronutrient balance",
            "Chronic perceived stress levels",
            "Regular physical activity",
        ],
        "educational_explanation": (
            "Endocrine signaling coordinates cortisol, insulin, thyroid, and growth-related "
            "pathways with daily light-dark, eating, and movement cycles. Short sleep and sustained "
            "stress are generally associated with altered appetite and stress-hormone rhythms, while "
            "regular physical movement supports metabolic insulin sensitivity."
        ),
        "related_body_regions": ["head_brain", "neck_shoulders", "abdomen_core"],
    },
    {
        "id": "immune",
        "name": "Immune System",
        "accent": "cyan",
        "basic_function": (
            "Defends tissues against pathogens, manages inflammation resolution, and coordinates "
            "cellular repair after physiological strain."
        ),
        "related_lifestyle_factors": [
            "Consistent adequate sleep duration",
            "Moderate physical activity without chronic overtraining",
            "Balanced nutrition and hydration",
            "Stress management and recovery habits",
        ],
        "educational_explanation": (
            "Immune surveillance relies on adequate sleep, energy availability, and balanced "
            "autonomic recovery. General physiological research associates regular moderate exercise "
            "and sufficient sleep with supportive immune regulation, while prolonged sleep loss or "
            "chronic high stress can strain recovery capacity."
        ),
        "related_body_regions": ["chest_thorax", "abdomen_core", "neck_shoulders"],
    },
    {
        "id": "integumentary",
        "name": "Integumentary System",
        "accent": "red",
        "basic_function": (
            "Forms the protective outer barrier of skin, hair, and nails while regulating body "
            "temperature via sweat and cutaneous blood flow."
        ),
        "related_lifestyle_factors": [
            "Daily hydration and fluid replacement",
            "Physical activity and thermoregulatory sweating",
            "Nutrient sufficiency and sleep recovery",
            "Perceived stress levels",
        ],
        "educational_explanation": (
            "Skin barrier integrity and thermoregulation depend on adequate hydration, peripheral "
            "circulation, and cellular turnover during rest. Sweating during physical activity "
            "dissipates heat and increases fluid replacement needs."
        ),
        "related_body_regions": ["head_brain", "upper_limbs", "hands", "lower_limbs", "feet"],
    },
]

BODY_REGIONS: List[Dict[str, Any]] = [
    {
        "id": "head_brain",
        "name": "Head & Cranial Region",
        "primary_systems": ["nervous", "endocrine", "cardiovascular", "integumentary"],
        "summary": "Central command for cognitive focus, sleep-wake circadian signaling, sensory processing, and autonomic control.",
        "relevant_factors": ["Sleep duration & quality", "Focus level", "Stress level", "Hydration"],
    },
    {
        "id": "neck_shoulders",
        "name": "Neck & Shoulders",
        "primary_systems": ["musculoskeletal", "nervous", "respiratory", "endocrine", "immune"],
        "summary": "Supports cervical posture, upper-limb stabilization, thyroid/lymphatic structures, and accessory breathing muscles.",
        "relevant_factors": ["Sitting posture", "Occupation type", "Stress tension", "Upper-body activity"],
    },
    {
        "id": "chest_thorax",
        "name": "Chest & Thorax",
        "primary_systems": ["cardiovascular", "respiratory", "immune", "musculoskeletal"],
        "summary": "Houses the heart and lungs within the protective rib cage, driving oxygen transport and circulation.",
        "relevant_factors": ["Aerobic activity", "Exercise intensity", "Sitting posture", "Stress & breathing"],
    },
    {
        "id": "abdomen_core",
        "name": "Abdomen & Digestive Core",
        "primary_systems": ["digestive", "endocrine", "immune", "musculoskeletal"],
        "summary": "Coordinates nutrient breakdown, hydration absorption, metabolic regulation, and core trunk stabilization.",
        "relevant_factors": ["Meal composition & timing", "Water intake", "Core movement", "Stress levels"],
    },
    {
        "id": "spine_back",
        "name": "Spine & Posterior Chain",
        "primary_systems": ["musculoskeletal", "nervous"],
        "summary": "Central structural axis protecting the spinal cord while transmitting loads during sitting and movement.",
        "relevant_factors": ["Sitting duration", "Daily steps", "Physical activity", "Sleep recovery"],
    },
    {
        "id": "upper_limbs",
        "name": "Upper Limbs & Arms",
        "primary_systems": ["musculoskeletal", "cardiovascular", "integumentary"],
        "summary": "Enables functional reach, lifting, resistance loading, and peripheral circulation.",
        "relevant_factors": ["Resistance or sports activity", "Protein intake", "Movement breaks"],
    },
    {
        "id": "hands",
        "name": "Hands & Wrists",
        "primary_systems": ["musculoskeletal", "nervous", "integumentary"],
        "summary": "Fine motor dexterity, grip strength, and tactile sensory feedback.",
        "relevant_factors": ["Desk ergonomics", "Grip/resistance training", "Hydration"],
    },
    {
        "id": "lower_limbs",
        "name": "Lower Limbs & Legs",
        "primary_systems": ["musculoskeletal", "cardiovascular", "integumentary"],
        "summary": "Primary locomotor engine driving weight-bearing movement, balance, and venous blood return.",
        "relevant_factors": ["Daily steps", "Active minutes", "Prolonged sitting", "Walking/running/cycling"],
    },
    {
        "id": "feet",
        "name": "Feet & Ankles",
        "primary_systems": ["musculoskeletal", "nervous", "integumentary"],
        "summary": "Weight-bearing foundation supporting balance, gait mechanics, and proprioception.",
        "relevant_factors": ["Daily step volume", "Standing/walking habits", "Footwear & mobility"],
    },
]

CAUSE_EFFECT_CHAINS: List[Dict[str, Any]] = [
    {
        "id": "sleep_deficit_cognition",
        "factor_key": "sleep",
        "lifestyle_factor": "Insufficient or Fragmented Sleep",
        "physiological_process": (
            "Reduced slow-wave and REM sleep cycles limit neural metabolic clearance and "
            "autonomic parasympathetic recovery overnight."
        ),
        "related_system_id": "nervous",
        "related_system_name": "Nervous System",
        "possible_effect": (
            "Lower daytime cognitive focus, heightened perceived stress sensitivity, and "
            "slower neuromuscular reaction readiness."
        ),
        "long_term_relationship": (
            "Chronic short sleep patterns are associated in population research with persistent "
            "fatigue, altered endocrine recovery signaling, and reduced immune resilience."
        ),
        "general_evidence_note": (
            "Established sleep physiology links short or low-quality sleep with reduced next-day "
            "alertness across populations; individual sensitivity varies."
        ),
        "metric_key": "avg_sleep_hours",
    },
    {
        "id": "aerobic_activity_circulation",
        "factor_key": "physical_activity",
        "lifestyle_factor": "Regular Moderate-to-Vigorous Physical Activity",
        "physiological_process": (
            "Sustained rhythmic muscle contraction increases heart rate, stroke volume, and "
            "pulmonary ventilation to match cellular oxygen demand."
        ),
        "related_system_id": "cardiovascular",
        "related_system_name": "Cardiovascular System",
        "possible_effect": (
            "Supports daytime energy, vascular responsiveness, and efficient oxygen delivery "
            "during routine tasks."
        ),
        "long_term_relationship": (
            "Sustained weekly aerobic and resistance training over months is linked with "
            "favorable cardiorespiratory endurance and musculoskeletal conditioning."
        ),
        "general_evidence_note": (
            "General exercise science associates consistent physical activity with favorable "
            "cardiorespiratory conditioning over weeks to months."
        ),
        "metric_key": "avg_active_minutes",
    },
    {
        "id": "prolonged_sitting_load",
        "factor_key": "movement",
        "lifestyle_factor": "Prolonged Uninterrupted Sitting",
        "physiological_process": (
            "Extended static posture reduces lower-limb muscle pump activity and sustains "
            "flexion load across lumbar and cervical structures."
        ),
        "related_system_id": "musculoskeletal",
        "related_system_name": "Musculoskeletal System",
        "possible_effect": (
            "May coincide with neck/back stiffness, sluggish lower-body circulation, and lower "
            "non-exercise energy expenditure."
        ),
        "long_term_relationship": (
            "Habitual high sitting without movement breaks is correlated with postural strain "
            "and reduced overall metabolic flexibility."
        ),
        "general_evidence_note": (
            "Ergonomic and sedentary-behavior research links long uninterrupted sitting blocks "
            "with musculoskeletal stiffness; frequent movement breaks help offset static load."
        ),
        "metric_key": "avg_sitting_minutes",
    },
    {
        "id": "nutrition_muscle_recovery",
        "factor_key": "nutrition",
        "lifestyle_factor": "Balanced Protein & Energy Intake",
        "physiological_process": (
            "Digested amino acids and carbohydrates supply substrates for muscle protein "
            "turnover and glycogen replenishment after movement."
        ),
        "related_system_id": "musculoskeletal",
        "related_system_name": "Musculoskeletal System",
        "possible_effect": (
            "Supports post-activity recovery, satiety, and steady daytime physical output."
        ),
        "long_term_relationship": (
            "Consistent adequate protein and nutrient-dense meals help maintain lean tissue "
            "and steady endocrine energy regulation over time."
        ),
        "general_evidence_note": (
            "Nutritional physiology demonstrates that dietary protein and adequate energy "
            "support tissue repair alongside physical activity."
        ),
        "metric_key": "avg_protein_g",
    },
    {
        "id": "hydration_digestive_transit",
        "factor_key": "hydration",
        "lifestyle_factor": "Consistent Daily Hydration",
        "physiological_process": (
            "Adequate fluid availability supports blood plasma volume, thermoregulation, "
            "enzymatic secretions, and smooth-muscle peristalsis."
        ),
        "related_system_id": "digestive",
        "related_system_name": "Digestive System",
        "possible_effect": (
            "Helps maintain digestive comfort, steady cognitive alertness, and skin hydration."
        ),
        "long_term_relationship": (
            "Consistent daily fluid habits support renal solute clearance, digestive transit, "
            "and thermoregulatory capacity during recurring activity."
        ),
        "general_evidence_note": (
            "General physiology recognizes regular fluid intake as supportive of normal "
            "digestive transit, plasma volume, and thermoregulation."
        ),
        "metric_key": "avg_water_ml",
    },
    {
        "id": "stress_respiratory_autonomic",
        "factor_key": "wellness",
        "lifestyle_factor": "Elevated Daily Stress & Mental Load",
        "physiological_process": (
            "Perceived stress activates sympathetic nervous system signaling, shifting breathing "
            "mechanics toward faster chest patterns and altering endocrine cortisol rhythms."
        ),
        "related_system_id": "respiratory",
        "related_system_name": "Respiratory System",
        "possible_effect": (
            "Can coincide with perceived fatigue, shallower breathing, reduced focus, and "
            "shoulder/neck tension."
        ),
        "long_term_relationship": (
            "Prolonged unrecovered stress can interact with sleep quality, digestive comfort, "
            "and immune recovery capacity."
        ),
        "general_evidence_note": (
            "Autonomic physiology shows bidirectional links between psychological stress, "
            "breathing rhythm, and perceived tension; self-reported logs reflect subjective experience."
        ),
        "metric_key": "avg_stress_level",
    },
    {
        "id": "daily_steps_bone_heart",
        "factor_key": "movement",
        "lifestyle_factor": "Consistent Daily Step Volume",
        "physiological_process": (
            "Repeated weight-bearing strides apply cyclical mechanical loading to bones and "
            "engage calf-muscle pumping to assist venous blood return."
        ),
        "related_system_id": "cardiovascular",
        "related_system_name": "Cardiovascular System",
        "possible_effect": (
            "Supports post-meal energy stability, joint mobility, and baseline circulatory flow."
        ),
        "long_term_relationship": (
            "Sustained daily walking habits are broadly associated with long-term cardiovascular, "
            "metabolic, and skeletal bone-density support."
        ),
        "general_evidence_note": (
            "Population movement studies link higher daily walking volume with general metabolic "
            "and musculoskeletal support."
        ),
        "metric_key": "avg_steps",
    },
]
