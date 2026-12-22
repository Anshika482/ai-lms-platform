import { pathToFileURL } from 'node:url';
import mongoose from 'mongoose';
import env from '../src/config/env.js';
import User from '../src/models/User.js';
import Course from '../src/models/Course.js';
import Enrollment from '../src/models/Enrollment.js';

export const backfillStudentEnrollments = async ({
  dryRun = false,
  confirm = false,
  connectFn = (uri) => mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 }),
  disconnectFn = () => mongoose.disconnect(),
} = {}) => {
  if (!dryRun && !confirm) {
    throw new Error('Execution aborted: pass --confirm to write changes or --dry-run to preview.');
  }

  await connectFn(env.mongodbUri);
  try {
    const [students, courses] = await Promise.all([
      User.find({ role: 'student', isActive: true, approvalStatus: 'approved' }).select('_id').lean(),
      Course.find({ status: 'published' }).select('_id').lean(),
    ]);

    const summary = {
      eligibleStudents: students.length,
      publishedCourses: courses.length,
      newEnrollments: 0,
      existingSkipped: 0,
      dryRun,
    };

    if (students.length === 0 || courses.length === 0) {
      return summary;
    }

    const existing = await Enrollment.find({
      student: { $in: students.map((s) => s._id) },
      course: { $in: courses.map((c) => c._id) },
    })
      .select('student course')
      .lean();

    const existingSet = new Set(existing.map((e) => `${e.student.toString()}:${e.course.toString()}`));
    const missingOps = [];

    for (const s of students) {
      for (const c of courses) {
        const key = `${s._id.toString()}:${c._id.toString()}`;
        if (existingSet.has(key)) {
          summary.existingSkipped += 1;
        } else {
          missingOps.push({
            updateOne: {
              filter: { student: s._id, course: c._id },
              update: {
                $setOnInsert: {
                  student: s._id,
                  course: c._id,
                  status: 'active',
                },
              },
              upsert: true,
            },
          });
        }
      }
    }

    if (dryRun) {
      summary.newEnrollments = missingOps.length;
      return summary;
    }

    if (missingOps.length > 0) {
      const res = await Enrollment.bulkWrite(missingOps, { ordered: false });
      summary.newEnrollments = res.upsertedCount || 0;
    }

    return summary;
  } finally {
    await disconnectFn();
  }
};

const runCli = async () => {
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has('--dry-run');
  const confirm = args.has('--confirm');

  try {
    const summary = await backfillStudentEnrollments({ dryRun, confirm });
    console.log('Backfill summary:', summary);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli();
}
