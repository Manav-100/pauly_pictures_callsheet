import type { AppState } from '../types/callSheet';
import { formatDateLocal } from './timeline';

export function createSeedState(referenceDate: Date = new Date()): AppState {
  const today = new Date(referenceDate);
  const tomorrow = new Date(referenceDate);
  tomorrow.setDate(today.getDate() + 1);

  const todayStr = formatDateLocal(today);
  const tomorrowStr = formatDateLocal(tomorrow);

  return {
    projectTitle: 'Pauly Junior Pictures Production No. 10',
    homepageBackground: '',
    crew: [
      {
        id: 'crew-1',
        name: 'Alphonse Puthren',
        role: '1st AD',
        phone: '+91 98470 11201',
        department: 'Production',
      },
      {
        id: 'crew-2',
        name: 'Shyju Khalid',
        role: 'Director of Photography',
        phone: '+91 98470 11202',
        department: 'Camera',
      },
      {
        id: 'crew-3',
        name: 'Girish Gangadharan',
        role: 'Gaffer',
        phone: '+91 98470 11203',
        department: 'Lighting',
      },
      {
        id: 'crew-4',
        name: 'Vishnu Govind',
        role: 'Production Sound Mixer',
        phone: '+91 98470 11204',
        department: 'Sound',
      },
      {
        id: 'crew-5',
        name: 'Ajayan Chalissery',
        role: 'Production Designer',
        phone: '+91 98470 11205',
        department: 'Art',
      },
      {
        id: 'crew-6',
        name: 'Nivin Pauly',
        role: 'Lead Actor',
        phone: '+91 98470 11206',
        department: 'Cast',
        character: 'SI Vivek',
      },
      {
        id: 'crew-7',
        name: 'Parvathy Thiruvothu',
        role: 'Lead Actor',
        phone: '+91 98470 11207',
        department: 'Cast',
        character: 'Adv. Meera',
      },
      {
        id: 'crew-8',
        name: 'Fahadh Faasil',
        role: 'Actor',
        phone: '+91 98470 11208',
        department: 'Cast',
        character: 'Rafi',
      },
      {
        id: 'crew-9',
        name: 'Basil Joseph',
        role: 'Actor',
        phone: '+91 98470 11209',
        department: 'Cast',
        character: 'Kunjumon',
      },
    ],
    days: [
      {
        id: 'day-1',
        title: 'Day 1 — Fort Kochi & Mattancherry',
        summary: 'Harbour jetty arrival, tea stall dialogue, warehouse chase & sunset sea wall.',
        date: todayStr,
        location: 'Fort Kochi Ferry Jetty, Calvathy Rd, Kochi',
        generalCallTime: '07:00',
        wrapTime: '18:30',
        castCalls: [
          {
            id: 'cc-1',
            crewMemberId: 'crew-6',
            name: 'Nivin Pauly',
            character: 'SI Vivek',
            callTime: '07:30',
            location: 'Vanity Basecamp, Bastion Bungalow Ground, Fort Kochi',
            phone: '+91 98470 11206',
          },
          {
            id: 'cc-2',
            crewMemberId: 'crew-8',
            name: 'Fahadh Faasil',
            character: 'Rafi',
            callTime: '10:00',
            location: 'Makeup Tent, Princess Street, Fort Kochi',
            phone: '+91 98470 11208',
          },
          {
            id: 'cc-3',
            crewMemberId: 'crew-7',
            name: 'Parvathy Thiruvothu',
            character: 'Adv. Meera',
            callTime: '15:30',
            location: 'Holding Area, David Hall Courtyard, Parade Rd, Fort Kochi',
            phone: '+91 98470 11207',
          },
        ],
        scenes: [
          {
            id: 'sc-1',
            sceneNumber: '1A',
            description: 'EXT. FERRY JETTY — Morning mist arrival & dock walk',
            time: '08:00',
            location: 'Fort Kochi Ferry Jetty, Pier 2, Calvathy Rd, Kochi',
            departments: ['Camera', 'Sound', 'Cast'],
            castMemberIds: ['crew-6'],
          },
          {
            id: 'sc-2',
            sceneNumber: '3',
            description: 'INT. HARBOUR TEA STALL — Vivek confronts Rafi over tea',
            time: '11:00',
            location: 'Kashi Corner Tea Stall, Burgher Street, Fort Kochi',
            departments: ['Camera', 'Lighting', 'Sound', 'Art', 'Cast'],
            castMemberIds: ['crew-6', 'crew-8'],
          },
          {
            id: 'sc-3',
            sceneNumber: '5B',
            description: 'EXT. SPICE WAREHOUSE ALLEY — Foot chase in rain rig',
            time: '14:00',
            location: 'Old Spice Warehouse Lane, Bazaar Rd, Mattancherry, Kochi',
            departments: ['Camera', 'Lighting', 'Grip & Electric', 'Cast'],
            castMemberIds: ['crew-6', 'crew-8'],
          },
          {
            id: 'sc-4',
            sceneNumber: '7',
            description: 'EXT. SEA WALL — Golden hour conversation with Adv. Meera',
            time: '16:45',
            location: 'Vasco da Gama Square Walkway, Fort Kochi',
            departments: ['Camera', 'Sound', 'Cast'],
            castMemberIds: ['crew-6', 'crew-7'],
          },
        ],
      },
      {
        id: 'day-2',
        title: 'Day 2 — Jew Town & Rooftop Climax',
        summary: 'Briefing room evidence reveal & courtyard rooftop radio standoff.',
        date: tomorrowStr,
        location: 'Jew Town Heritage Courtyard, Mattancherry, Kochi',
        generalCallTime: '08:00',
        wrapTime: '17:30',
        castCalls: [
          {
            id: 'cc-4',
            crewMemberId: 'crew-6',
            name: 'Nivin Pauly',
            character: 'SI Vivek',
            callTime: '08:30',
            location: 'Jew Town Heritage Courtyard, Mattancherry, Kochi',
            phone: '+91 98470 11206',
          },
          {
            id: 'cc-5',
            crewMemberId: 'crew-9',
            name: 'Basil Joseph',
            character: 'Kunjumon',
            callTime: '08:45',
            location: 'Jew Town Heritage Courtyard, Mattancherry, Kochi',
            phone: '+91 98470 11209',
          },
        ],
        scenes: [
          {
            id: 'sc-5',
            sceneNumber: '9',
            description: 'INT. BRIEFING ROOM — Kunjumon brings the missing logbook',
            time: '09:15',
            location: 'Old Police Quarters, Synagogue Lane, Mattancherry, Kochi',
            departments: ['Camera', 'Lighting', 'Art', 'Cast'],
            castMemberIds: ['crew-6', 'crew-9'],
          },
          {
            id: 'sc-6',
            sceneNumber: '12A',
            description: 'EXT. COURTYARD ROOFTOP — Final standoff & harbour radio transmission',
            time: '14:30',
            location: 'Pepper House Rooftop, Calvathy Rd, Fort Kochi',
            departments: ['Camera', 'Lighting', 'Sound', 'Grip & Electric', 'Cast'],
            castMemberIds: ['crew-6', 'crew-9'],
          },
        ],
      },
    ],
  };
}
  