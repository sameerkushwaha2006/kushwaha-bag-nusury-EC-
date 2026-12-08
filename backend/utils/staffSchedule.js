const mongoose = require('mongoose');
const { StaffDay, MaliBooking } = require('../models/MaliBooking');

async function withStaffDay(staff, day, work) {
  try {
    return await mongoose.connection.transaction(async session => {
      // Serialize visit and nursery assignment writers before checking availability.
      await StaffDay.updateOne({ _id: staff + ':' + day }, { $inc: { revision: 1 } }, { upsert: true, session });
      return work(session);
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    throw Object.assign(new Error('Schedule changed. Reload and try again.'), { status: 409 });
  }
}

function conflictingVisits(staff, day) {
  return { 'assignment.staff': staff, 'quote.day': day, status: { $in: ['scheduled', 'completed'] } };
}

module.exports = { withStaffDay, conflictingVisits };
