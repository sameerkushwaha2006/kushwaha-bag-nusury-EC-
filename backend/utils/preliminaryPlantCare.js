const indicators = {
  yellowing: 'Check whether yellowing starts with the oldest leaves or the newest growth. Note any recent change in watering, light or potting.',
  wilting: 'Feel the potting mix below the surface and check the drainage holes. Both dry soil and waterlogged roots can cause wilting.',
  spots: 'Check both sides of the affected leaves and photograph the healthy and affected areas in daylight. Keep affected plants separate if you can.',
  insects: 'Look under leaves and along the stems. Photograph visible insects and any webbing or residue before changing care.',
};

function preliminaryCare(symptom) {
  return typeof symptom === 'string' && Object.hasOwn(indicators, symptom) ? {
    advice: indicators[symptom],
    uncertainty: 'These are preliminary checks based on the selected symptom. The cause is uncertain. A qualified person can review the photos and plant history.',
  } : null;
}

module.exports = { preliminaryCare };
