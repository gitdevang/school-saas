// app/api/seed/route.js
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import bcrypt from 'bcryptjs';
import { faker } from '@faker-js/faker';
import User from '@/models/User';
import AcademicSetup from '@/models/AcademicSetup';

export async function GET() {
    try {
        await connectToDatabase();

        // Safety Check: Clear old dummy users
        await User.deleteMany({ role: { $ne: 'super_admin' } });

        // Master Data fetch karo taaki sensible subjects mil sakein
        const academicSetups = await AcademicSetup.find({}).lean();
        if (academicSetups.length === 0) {
            return NextResponse.json({ error: "No Academic Setup found. Please hit /api/seed-setup first!" }, { status: 400 });
        }

        const commonPassword = await bcrypt.hash('Password@123', 10);
        const usersToInsert = [];

        // ==========================================
        // 1. GENERATE ADMIN & STAFF
        // ==========================================
        usersToInsert.push(
            {
                name: "Ramesh Office", email: "clerk@school.com", password: commonPassword,
                role: "admin", designation: "Office Clerk",
                classTeacher: "", managedClasses: []
            },
            {
                name: "Principal Sir", email: "principal@school.com", password: commonPassword,
                role: "admin", designation: "Principal",
                classTeacher: "", managedClasses: []
            }
        );

        // ==========================================
        // 2. PREPARE THE DISTRIBUTION ALGORITHM
        // ==========================================
        const sections = ['A', 'B'];
        const classTeachersList = [];
        let pendingSubjectsPool = []; // Jo subjects class teacher nahi padhayega, wo yahan aayenge

        // ==========================================
        // 3. GENERATE 42 CLASS TEACHERS
        // ==========================================
        academicSetups.forEach((setup, index) => {
            sections.forEach(sec => {
                // Class Teacher ke liye koi ek sensible subject uthao uski hi class se
                const mainSubject = faker.helpers.arrayElement(setup.subjects);
                const classTeacherString = `${setup.className}-${sec}`;

                const teacherData = {
                    name: `${faker.person.firstName()} ${faker.person.lastName()}`,
                    email: `teacher${classTeachersList.length + 1}@school.com`,
                    password: commonPassword,
                    role: "teacher",
                    designation: `TGT/PGT ${mainSubject}`,
                    classTeacher: classTeacherString,
                    mainSubject: mainSubject, // Temp field for cross-matching later
                    managedClasses: [
                        { className: setup.className, section: sec, subject: mainSubject }
                    ]
                };
                
                classTeachersList.push(teacherData);

                // Class ke baaki bache hue subjects ko Pool mein daal do doosre teachers ke liye
                setup.subjects.forEach(sub => {
                    if (sub !== mainSubject) {
                        pendingSubjectsPool.push({ className: setup.className, section: sec, subject: sub });
                    }
                });
            });
        });

        // ==========================================
        // 4. GENERATE 10 SPECIALIZED TEACHERS
        // ==========================================
        const specialistRoles = ['Computer', 'Physical Education', 'Music', 'Drawing', 'G.K'];
        const specialistTeachersList = [];

        for (let i = 0; i < 10; i++) {
            const specSubject = specialistRoles[i % specialistRoles.length];
            
            // Pool mein se is specialist ke subjects dhoondo aur isko assign kardo
            const matchedSubjects = pendingSubjectsPool.filter(p => p.subject === specSubject);
            // In assigned subjects ko pool se hata do
            pendingSubjectsPool = pendingSubjectsPool.filter(p => p.subject !== specSubject);

            specialistTeachersList.push({
                name: `${faker.person.firstName()} (Specialist)`,
                email: `specialist${i + 1}@school.com`,
                password: commonPassword,
                role: "teacher",
                designation: `${specSubject} Instructor`,
                classTeacher: "", 
                managedClasses: matchedSubjects // Pura array assign kar diya
            });
        }

        // ==========================================
        // 5. DISTRIBUTE REMAINING SUBJECTS (Cross-Teaching)
        // ==========================================
        // Jo subjects pool mein bach gaye (jaise Hindi, Maths), unko baaki Class Teachers mein unke "mainSubject" ke hisaab se baant do
        pendingSubjectsPool.forEach(pending => {
            // Aise teacher dhoondo jiska main subject match karta ho
            let matchingTeachers = classTeachersList.filter(t => t.mainSubject === pending.subject);
            
            // Agar koi exact match nahi mila, toh randomly kisi bhi teacher ko de do
            if (matchingTeachers.length === 0) {
                matchingTeachers = classTeachersList; 
            }

            const selectedTeacher = faker.helpers.arrayElement(matchingTeachers);
            selectedTeacher.managedClasses.push({
                className: pending.className,
                section: pending.section,
                subject: pending.subject
            });
        });

        // Temp field (mainSubject) hata kar final array ready karo
        const finalTeachersData = classTeachersList.map(({ mainSubject, ...rest }) => rest);

        // ==========================================
        // 6. SAVE TO DATABASE
        // ==========================================
        const allUsersToInsert = [...usersToInsert, ...finalTeachersData, ...specialistTeachersList];
        await User.insertMany(allUsersToInsert);

        return NextResponse.json({
            message: "🔥 Sensible Super-Seed Successful!",
            stats: {
                totalUsersInserted: allUsersToInsert.length,
                classTeachers: classTeachersList.length,
                specializedTeachers: specialistTeachersList.length,
            }
        }, { status: 201 });

    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: "Seeding Failed", details: error.message }, { status: 500 });
    }
}


// // app/api/seed-setup/route.js
// import { NextResponse } from 'next/server';
// import connectToDatabase from '@/lib/mongodb';
// import AcademicSetup from '@/models/AcademicSetup';

// export async function GET() {
//   try {
//     await connectToDatabase();

//     // Pehle ka kachra saaf karo
//     await AcademicSetup.deleteMany({});

//     const setupData = [];

//     // 1. PRE-PRIMARY (Nursery, LKG, UKG)
//     const prePrimaryClasses = ['Nursery', 'LKG', 'UKG'];
//     prePrimaryClasses.forEach(cls => {
//       setupData.push({
//         className: cls,
//         subjects: ['English', 'Hindi', 'Maths', 'Rhymes', 'Drawing'],
//         monthlyTuitionFee: 1500
//       });
//     });

//     // 2. PRIMARY (1st to 5th) - Loop ka magic
//     for (let i = 1; i <= 5; i++) {
//       setupData.push({
//         className: `${i}${i === 1 ? 'st' : i === 2 ? 'nd' : i === 3 ? 'rd' : 'th'}`,
//         subjects: ['English', 'Hindi', 'Mathematics', 'EVS', 'Computer', 'G.K'],
//         monthlyTuitionFee: 2000 + (i * 100) // Fee slightly increases per class
//       });
//     }

//     // 3. MIDDLE (6th to 8th)
//     for (let i = 6; i <= 8; i++) {
//       setupData.push({
//         className: `${i}th`,
//         subjects: ['English', 'Hindi', 'Mathematics', 'Science', 'Social Studies', 'Sanskrit', 'Computer'],
//         monthlyTuitionFee: 2500 + ((i - 5) * 150)
//       });
//     }

//     // 4. SECONDARY (9th & 10th)
//     for (let i = 9; i <= 10; i++) {
//       setupData.push({
//         className: `${i}th`,
//         subjects: ['English', 'Hindi', 'Mathematics', 'Science', 'Social Studies', 'IT'],
//         monthlyTuitionFee: 3000
//       });
//     }

//     // 5. SENIOR SECONDARY (11th & 12th) - Streams Logic
//     const streams = [
//       { name: 'PCM', subjects: ['English', 'Physics', 'Chemistry', 'Mathematics', 'Physical Education'] },
//       { name: 'PCB', subjects: ['English', 'Physics', 'Chemistry', 'Biology', 'Physical Education'] },
//       { name: 'Commerce', subjects: ['English', 'Accountancy', 'Business Studies', 'Economics', 'Maths'] },
//       { name: 'Arts', subjects: ['English', 'History', 'Geography', 'Political Science', 'Physical Education'] }
//     ];

//     for (let i = 11; i <= 12; i++) {
//       streams.forEach(stream => {
//         setupData.push({
//           className: `${i}th ${stream.name}`,
//           subjects: stream.subjects,
//           monthlyTuitionFee: 4000
//         });
//       });
//     }

//     // Database mein ek sath insert kar do
//     await AcademicSetup.insertMany(setupData);

//     return NextResponse.json({
//       message: "🔥 Academic Master Data Seeded Automatically!",
//       totalClassesConfigured: setupData.length,
//       dataPreview: setupData.slice(0, 5) // Postman pe dekhne ke liye top 5
//     }, { status: 201 });

//   } catch (error) {
//     console.error(error);
//     return NextResponse.json({ error: "Setup Seeding Failed", details: error.message }, { status: 500 });
//   }
// }