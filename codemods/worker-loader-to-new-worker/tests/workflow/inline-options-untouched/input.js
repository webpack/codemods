import Worker from 'worker-loader?{"inline":"fallback"}!./heavy.js';

export default new Worker();
