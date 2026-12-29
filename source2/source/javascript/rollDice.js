const rollWeaponAttack = function ({trigger,attributes,sections,casc}) {
   k.log(`Weapon Roll trigger: ${JSON.stringify(trigger)}`);
   //k.log(`Roll attributes: ${JSON.stringify(attributes)}`);
   if ( trigger.name == '' || trigger.listener.startsWith('change:') ) {
      return; 
   }/* "listener":"change:repeating_weapons:name" */
   const rollObj = {};
   const [section,rowID,base] = k.parseTriggerName(trigger.name);
   const row =`${section}_${rowID}`;
   
   rollObj.weaponRoll = true; 
   rollObj.charname = attributes.character_name; 
   //k.log('Name is '+ attributes[`${row}name`]);
   rollObj.name = attributes[`${row}_name`];

   rollObj.skillAttr = attributes[`${row}_skill`]||row;
   k.log(`Weapon skill: ${rollObj.skillAttr}`);
   if ( rollObj.skillAttr == 'manual' || rollObj.skillAttr == 'custom' ) {
      rollObj.rollSkill = attributes[`${row}_fv`];
      rollObj.rollSkillMod = 0;
   } else {
      rollObj.rollSkill = attributes[`${rollObj.skillAttr}_fv`];
      rollObj.rollSkillMod = attributes[`${rollObj.skillAttr}_mod`]||0;
   } /* */
   //k.log(`Skill level is `+attributes[skillAttr]);
   rollObj.rollWeaponMod = attributes[`${row}_weapon_mod`]||0;
   rollObj.target = rollObj.rollSkill + rollObj.rollSkillMod + rollObj.rollWeaponMod;
   rollObj.damageButton = true;
   rollObj.damageDice = section ?
      attributes[`${row}_damage`] :
      attributes[`${base.replace(/-/g,'_').replace(/_action/,'').toLowerCase()}_damage`];
   rollObj.damageDice = rollObj.damageDice.toString().replaceAll(/[Tt]/g,'D');
   rollObj.damageDicePerf = rollObj.damageDice.toString().replaceAll(/(\d+)(D)(\d+)/g,'$1*$3');
   if ( attributes['use_sp'] == 1 && ( attributes[`${row}_pain`] != undefined || attributes[`${row}_pain`] != '' ) ) {
      console.log(`------- Calculating pain dice: ${attributes[`${row}_pain`]}`);
      rollObj.painDice = section ?
         attributes[`${row}_pain`] :
         attributes[`${base.replace(/-/g,'_').replace(/_action/,'').toLowerCase()}_pain`];
      rollObj.painDice = rollObj.painDice.toString().replaceAll(/[Tt]/g,'D');
      rollObj.painDicePerf = rollObj.painDice.toString().replaceAll(/(\d+)(D)(\d+)/g,'$1*$3');
   } else { 
      console.log(`------- No pain dice: ${attributes[`${row}_pain`]}`);
      rollObj.painDice = 0; 
   }
   console.log(`------- damage dice: ${rollObj.damageDice}, pain dice : ${rollObj.painDice}`);
   console.log(`------- Perfect damage: ${rollObj.damageDicePerf}, perfect pain : ${rollObj.painDicePerf}`);

   const ranged = parseInt(attributes[`${row}_range`].toString().replaceAll(/\D*/g,''))||0; 
   rollObj.ranged = ranged > 4 ? 1 : 0; 

   // Overencumberance modifier
   if ( attributes.smi_encumb_mod != '' && attributes[`${rollObj.skillAttr}_attr`] == 'smi' ) {
      k.log(`Weapon skill ${rollObj.skillAttr} is based on SMI and there is a negative SMI modifier`);
   }
   const encumbranceModStr = ( attributes.smi_encumb_mod != '' && attributes[`${rollObj.skillAttr}_attr`] == 'smi' ) ?
                              ` ${attributes.smi_encumb_mod} [${getTranslationByKey('overencumbered')}]` : '';
   rollObj.skillAttrMod = ( attributes.smi_encumb_mod != '' && attributes[`${rollObj.skillAttr}_attr`] == 'smi' ) ? attributes.smi_encumb_mod : 0; 

   k.log(`Damage bonus ${attributes[`${row}_damagebonus`]} == ${attributes[`${row}_damagebonus`] == '1'} with ${attributes['sb']}`);
   rollObj.damageBonus = attributes[`${row}_damagebonus`] == 1 ? true : false; 
   rollObj.damageBonusStr = !rollObj.damageBonus ? '' : `+ ${attributes['sb'].toString().replaceAll(/[Tt]/g,'D')} [${getTranslationByKey('damagebonus')}]`; 
   rollObj.damageBonusPerfStr = !rollObj.damageBonus ? '' : `+ ${attributes['sb'].toString().replaceAll(/[Tt]/g,'D').replaceAll(/(\d+)(D)(\d+)/g,'$1*$3')} [${getTranslationByKey('damagebonus')}]`; 
   /* if (attributes[`${row}_damagebonus`] == '1') {
      const damageBonus = attributes[`sb`],
            damageBonusMod = attributes[`sb_mod`],
            bonus = attributes.sb_mod != '' ? damageBonus : damageBonusMod;
         k.log(`--- Roll Damage bonus ${attributes[`sb`]} == ${bonus}`);
      k.log(`Damage bonus ? ${damageBonusMod == '' || damageBonusMod == undefined}`)
      rollObj.damageBonus = /[Tt]/g.test(bonus) ? bonus.toString().replaceAll(/[Tt]/g,'D') : bonus;
      //rollObj.damageBonus = rollObj.damageBonus.test(/Tt/g) ? rollObj.damageBonus.replace(/[Tt]/g,'D') : rollObj.damageBonus;
      const dmgBonusStr = rollObj.damageBonus && rollObj.damageBonus != '' ? `+${rollObj.damageBonus}[${getTranslationByKey('damagebonus')}]` : '';
  
      } */
   //rollObj.hitareas = true;

   rollObj.secretRoll = attributes.whisper == '/sr' ? 1 : 0;
   rollObj.secretRoll = attributes[`${rollObj.skillAttr}_type`] == 'asecret' ? 1 : rollObj.secretRoll; 

   rollObj.rollStr = rollObj.secretRoll ? attributes['templatestartsecret'] + ` {{roll-name=${rollObj.name}}}` : attributes['templatestart'] + ` {{roll-name=${rollObj.name}}}`;
   rollObj.rollStr += ` {{roll1=[[1d20cs<1cf>20]]}} {{roll2=[[1d20cs<${rollObj.rollSkill}cf>20]]}} {{rolld3=[[1D3]]}} {{target=[[${parseInt(rollObj.target)}${encumbranceModStr}]]}} {{ranged=[[${rollObj.ranged}]]}}`;
   rollObj.rollStr += ` {{damageRoll=[[0]]}} {{painRoll=[[0]]}} {{button-label=^{damage}}} {{secretroll=[[${rollObj.secretRoll}]]}}`;


   //k.log(`Roll object before execute: ${JSON.stringify(rollObj)}`);
   //const rollCrit = Math.ceil(rollSkill / 10) != 0 ? Math.ceil(rollSkill / 10) : 1;
   executeRoll({rollObj,attributes,sections});
}
k.registerFuncs({rollWeaponAttack});

const rollTrainedSkill = function ({trigger,attributes,sections,casc}) {
   k.log(`Roll trigger: ${JSON.stringify(trigger)}`);
   const rollObj = {};
   const [section,rowID] = k.parseTriggerName(trigger.name);
   k.log(`Section for trained skill roll: ${section}`);

   rollObj.skillAttr = section ? 
                     `${section}_${rowID}` : 
                     trigger.name.replace(/-roll/,'').replace(/-action/,'').replaceAll(/-/g,'_').toLowerCase();
   k.log(`SKill attr in Roll Dice: ${rollObj.skillAttr}`);
   /* rollObj.name = attributes[`${rollObj.skillAttr}_text`];
   if ( rollObj.name == 'custom-skill' ) {
      rollObj.name = attributes[`${rollObj.skillAttr}_name`];
   } */
   rollObj.name = attributes[`${rollObj.skillAttr}_name`];
   k.log(`Skill attribute ${rollObj.skillAttr} is `+attributes[`${rollObj.skillAttr }_fv`]);
   rollObj.rollSkill = attributes[`${rollObj.skillAttr}_fv`];
   rollObj.rollSkillMod = attributes[`${rollObj.skillAttr}_mod`];
   rollObj.target = rollObj.rollSkill + rollObj.rollSkillMod;

      // Overencumberance modifier
   if ( attributes.smi_encumb_mod != '' && attributes[`${rollObj.skillAttr}_attr`] == 'smi' ) {
      k.log(`Trained skill ${rollObj.skillAttr} is based on SMI and there is a negative SMI modifier`);
   }
   const encumbranceModStr = ( attributes.smi_encumb_mod != '' && attributes[`${rollObj.skillAttr}_attr`] == 'smi' ) ?
                              ` ${attributes.smi_encumb_mod} [${getTranslationByKey('overencumbered')}]` : '';
   rollObj.skillAttrMod = ( attributes.smi_encumb_mod != '' && attributes[`${rollObj.skillAttr}_attr`] == 'smi' ) ? attributes.smi_encumb_mod : 0; 

   rollObj.secretRoll = attributes.whisper == '/sr' ? 1 : 0;
   k.log(`${rollObj.name} skill type ${attributes[`${rollObj.skillAttr}_type`]}`);
   rollObj.secretRoll = attributes[`${rollObj.skillAttr}_type`] == 'asecret' ? 1 : rollObj.secretRoll; 

   rollObj.rollStr = rollObj.secretRoll ? attributes['templatestartsecret'] + ` {{roll-name=${rollObj.name}}}` : attributes['templatestart'] + ` {{roll-name=${rollObj.name}}}`;
   rollObj.rollStr += ` {{roll1=[[1d20cs<1cf>20]]}} {{roll2=[[1d20cs<${rollObj.rollSkill}cf>20]]}} {{rolld3=[[1D3]]}} {{target=[[${parseInt(rollObj.target)}${encumbranceModStr}]]}} {{secretroll=[[${rollObj.secretRoll}]]}}`;
   

   //k.log(`Roll object before execute: ${JSON.stringify(rollObj)}`);
   //const rollCrit = Math.ceil(rollSkill / 10) != 0 ? Math.ceil(rollSkill / 10) : 1;
   executeRoll({rollObj,attributes});
}
k.registerFuncs({rollTrainedSkill});

const rollRepeatingSkill = function ({trigger,attributes,sections,casc}) {
   k.log(`Roll trigger: ${JSON.stringify(trigger)}`);
   const rollObj = {};
   const [section,rowID] = k.parseTriggerName(trigger.name);
   
   k.log(`Section ${section} and id ${rowID}`);
   rollObj.skillAttr = section ? 
                        `${section}_${rowID}` : 
                        trigger.name.startsWith("repeating-besvarjelse") ?
                        trigger.name.replace(/-roll/,'').replaceAll(/-/g,'_').toLowerCase() : 
                        trigger.name.replace(/-action/,'').toLowerCase();
   k.log(`Skill attr: ${rollObj.skillAttr}`);
   rollObj.name = attributes[`${rollObj.skillAttr}_name`];
   if ( section.startsWith('repeating_martialart') ) {
      rollObj.skillAttr = section.replace(/repeating_/,'');
      k.log(`Martial art skill attr: ${rollObj.skillAttr}`);
   }
   rollObj.rollSkill = attributes[`${rollObj.skillAttr}_fv`];
   k.log(`FV value: ${rollObj.rollSkill}`);
   rollObj.rollSkillMod = attributes[`${rollObj.skillAttr}_mod`];
   rollObj.target = rollObj.rollSkill + rollObj.rollSkillMod;

   // Overencumberance modifier
   if ( attributes.smi_encumb_mod != '' && attributes[`${rollObj.skillAttr}_attr`] == 'smi' ) {
      k.log(`Repeating skill ${rollObj.skillAttr} is based on SMI and there is a negative SMI modifier`);
   }
   const encumbranceModStr = ( attributes.smi_encumb_mod != '' && attributes[`${rollObj.skillAttr}_attr`] == 'smi' ) ?
                              ` ${attributes.smi_encumb_mod} [${getTranslationByKey('overencumbered')}]` : '';
   rollObj.skillAttrMod = ( attributes.smi_encumb_mod != '' && attributes[`${rollObj.skillAttr}_attr`] == 'smi' ) ? attributes.smi_encumb_mod : 0; 
   
   rollObj.secretRoll = attributes.whisper == '/sr' ? 1 : 0;
   rollObj.secretRoll = attributes[`${rollObj.skillAttr}_type`] == 'asecret' ? 1 : rollObj.secretRoll; 

   rollObj.rollStr = rollObj.secretRoll ? attributes['templatestartsecret'] + ` {{roll-name=${rollObj.name}}}` : attributes['templatestart'] + ` {{roll-name=${rollObj.name}}}`;

   rollObj.rollStr += ` {{roll1=[[1d20cs<1cf>20]]}} {{roll2=[[1d20cs<${rollObj.rollSkill}cf>20]]}} {{rolld3=[[1D3]]}} {{target=[[${parseInt(rollObj.target)}${encumbranceModStr}]]}} {{secretroll=[[${rollObj.secretRoll}]]}}`;

   executeRoll({rollObj,attributes});
}
k.registerFuncs({rollRepeatingSkill});

const rollRepeatingSpell = async function ({trigger,attributes,sections,casc}) {
   k.log(`Roll trigger: ${JSON.stringify(trigger)}`);
   const rollObj = {};
   const [section,rowID] = k.parseTriggerName(trigger.name);
   
   k.log(`Section ${section} and id ${rowID}`);
   rollObj.skillAttr = section ? 
                        `${section}_${rowID}` : 
                        trigger.name.startsWith("repeating-besvarjelse") ?
                        trigger.name.replace(/-roll/,'').replaceAll(/-/g,'_').toLowerCase() : 
                        trigger.name.replace(/-action/,'').toLowerCase();
   k.log(`Spell attr: ${rollObj.skillAttr}`);
   rollObj.name = attributes[`${rollObj.skillAttr}_name`];
   rollObj.rollSkill = attributes[`${rollObj.skillAttr}_fv`];
   rollObj.spellLevel = parseInt(attributes[`${rollObj.skillAttr}_e`]||1);
   /* if ( parseInt(attributes.psypoang) < parseInt(rollObj.spellLevel) ) {
      const noPsyRoll = await startRoll(`/w gm Inte tillräckligt med PSY-poäng!`);
      finishRoll(noPsyRoll.rollId);
      return; 
   } */
   k.log(`Spell S value: ${rollObj.rollSkill}`);
   rollObj.rollEffectMod = (rollObj.spellLevel - 1) * 2;
   const effectModStr = rollObj.spellLevel == 1 ? `` : ` -${rollObj.rollEffectMod}[${k.getTranslationByKey('spell-level')}]`;
   rollObj.rollSkillMod = attributes[`${rollObj.skillAttr}_mod`];
   const rollModStr = parseInt(rollObj.rollSkillMod) != 0 ? ` ${rollObj.rollSkillMod}[${k.getTranslationByKey('skill-mod')}]` : ``;
   //rollObj.target = rollObj.rollSkill + rollObj.rollSkillMod - rollObj.rollEffectMod;
   rollObj.target = rollObj.rollSkill;

   if( attributes[`${rollObj.skillAttr}_effect1`] == 1 ) {

   }
 
   rollObj.secretRoll = attributes.whisper == '/sr' ? 1 : 0;
   rollObj.secretRoll = attributes[`${rollObj.skillAttr}_type`] == 'asecret' ? 1 : rollObj.secretRoll; 

   rollObj.rollStr = rollObj.secretRoll ? attributes['templatestartsecret'] + ` {{roll-name=${rollObj.name} E${rollObj.spellLevel}}}` : attributes['templatestart'] + ` {{roll-name=${rollObj.name} E${rollObj.spellLevel}}}`;

   rollObj.rollStr += ` {{roll1=[[1d20cs<1cf>20]]}} {{roll2=[[1d20cs<${rollObj.rollSkill}cf>20]]}} {{rolld3=[[1D3]]}} {{spell-level=[[${rollObj.spellLevel}]]}} {{target=[[${parseInt(rollObj.target)}${effectModStr}${rollModStr}]]}} {{secretroll=[[${rollObj.secretRoll}]]}}`;

   rollObj.effectName = attributes[`${rollObj.skillAttr}_effect1_name`];
   if( attributes[`${rollObj.skillAttr}_effect1`] == 1 ) {
      if( attributes[`${rollObj.skillAttr}_effect1_type`] == 'damage' ) {
         rollObj.damageButton = true;
         rollObj.damageDice = attributes[`${rollObj.skillAttr}_effect1_dice`];
         rollObj.damageDice = rollObj.damageDice.toString().replaceAll(/[Tt]/g,'D');
         rollObj.damageDice = rollObj.damageDice.toString().replaceAll(/E/g,rollObj.spellLevel); 
         rollObj.damageDicePerf = rollObj.damageDice; 
         rollObj.damageBonusStr = rollObj.damageBonusPerfStr = rollObj.painBonusPerfStr = rollObj.painBonusPerfStr = '';
         console.log('Spell damage roll object : '+JSON.stringify(rollObj));
         rollObj.rollStr += ` {{damageRoll=[[0]]}} {{painRoll=[[0]]}} {{button-label=^{damage}}}`        
         if ( attributes['use_sp'] == 1 ) {
            //console.log(`------- Calculating pain dice: ${attributes[`${rollObj.skillAttr}_pain`]}`);
            //rollObj.painDice = attributes[`${rollObj.skillAttr}_pain`];
            rollObj.painDice = rollObj.damageDice;
            rollObj.painDicePerf = rollObj.damageDice;
            //rollObj.painDice = rollObj.painDice.toString().replaceAll(/[Tt]/g,'D');
         } else { 
            console.log(`------- No pain dice: ${attributes[`${rollObj.skillAttr}_pain`]}`);
            rollObj.painDice = 0; 
         }
      } else {
         rollObj.effectButton = true; 
         rollObj.effectDice = attributes[`${rollObj.skillAttr}_effect1_dice`];
         rollObj.effectDice = rollObj.effectDice.toString().replaceAll(/E/g,rollObj.spellLevel); 
      }
   }

   //k.log(`Roll object before execute: ${JSON.stringify(rollObj)}`);
   //const rollCrit = Math.ceil(rollSkill / 10) != 0 ? Math.ceil(rollSkill / 10) : 1;
   executeRoll({rollObj,attributes});
}
k.registerFuncs({rollRepeatingSpell});


const rollSkill = function ({trigger,attributes,sections,casc}) {
   k.log(`Skill Roll trigger: ${JSON.stringify(trigger)}`);
   //k.log(`Spine for weapon types: ${JSON.stringify(spine.weaponskills)}`);
   const rollObj = {};
   //const [section,rowID,base] = k.parseTriggerName(trigger.name);
   const name = trigger.name.replace(/-action/,'').toLowerCase();
   //k.log(`Base is ${name}`);
   //k.log(`Base translated is ${getTranslationByKey(name)}`);
   //k.log('Name is '+base.replace(/-/g,'_').replace(/_action/,'').toLowerCase());
   rollObj.name = getTranslationByKey(name) ? getTranslationByKey(name) : name;
   rollObj.skillAttr = name.replace(/-/g,'_').replace(/_action/,'').replace(/_roll/,'').toLowerCase();
   //k.log(`Roll name is `+rollObj.name);
   k.log(`Roll attribute is `+rollObj.skillAttr);
   
   rollObj.rollSkill = attributes[`${rollObj.skillAttr}_fv`];
   rollObj.rollSkillMod = attributes[`${rollObj.skillAttr}_mod`]||0;
   rollObj.target = rollObj.rollSkill + rollObj.rollSkillMod;

   // Overencumberance modifier
   if ( attributes.smi_encumb_mod != '' && attributes[`${rollObj.skillAttr}_attr`] == 'smi' ) {
      k.log(`Skill ${rollObj.skillAttr} is based on SMI and there is a negative SMI modifier`);
   }
   const encumbranceModStr = ( attributes.smi_encumb_mod != '' && attributes[`${rollObj.skillAttr}_attr`] == 'smi' ) ?
                              ` ${attributes.smi_encumb_mod} [${getTranslationByKey('overencumbered')}]` : '';
   rollObj.skillAttrMod = ( attributes.smi_encumb_mod != '' && attributes[`${rollObj.skillAttr}_attr`] == 'smi' ) ? attributes.smi_encumb_mod : 0; 

   rollObj.secretRoll = attributes.whisper == '/sr' ? 1 : 0;
   rollObj.secretRoll = attributes[`${rollObj.skillAttr}_type`] == 'asecret' ? 1 : rollObj.secretRoll; 

   rollObj.rollStr = rollObj.secretRoll ? attributes['templatestartsecret'] + ` {{roll-name=${rollObj.name}}}` : attributes['templatestart'] + ` {{roll-name=${rollObj.name}}}`;
   
   rollObj.rollStr += ` {{roll1=[[1d20cs<1cf>20]]}} {{roll2=[[1d20cs<${rollObj.rollSkill}cf>20]]}} {{rolld3=[[1D3]]}} {{target=[[${parseInt(rollObj.target)}${encumbranceModStr}]]}} {{secretroll=[[${rollObj.secretRoll}]]}}`;

   k.log(`Roll object is: ${JSON.stringify(rollObj)}`);
   executeRoll({rollObj,attributes});
}
k.registerFuncs({rollSkill});

const rollAttribute = function ({trigger,attributes,sections,casc}) {
   //k.log(`Roll trigger: ${JSON.stringify(trigger)}`);
   const rollObj = {};
   const [section,rowID,base] = k.parseTriggerName(trigger.name);
   //k.log(`Base is ${base}`);
   //k.log('Name is '+base.replace(/-/g,'_').replace(/_action/,'').toLowerCase());
   const attr = base.replace(/attr-/,'').replace(/roll-/,'').replace(/_action/,'').toLowerCase();
   rollObj.name = getTranslationByKey(attr.toLowerCase())||attr.charAt(0).toUpperCase() + attr.slice(1);
   //k.log(`Skill attribute is `+attr);
   //k.log(`Skill level is `+`${attributes[attr]}`);
   rollObj.rollSkill = rollObj.attribute = attributes[attr+'_fv'];
   rollObj.attrFvModStr = attributes[attr+'_encumb_mod'] != '' ? ` ${attributes[attr+'_encumb_mod']} [${getTranslationByKey('overencumbered')}]` : '';
   rollObj.skillAttrMod = attributes[attr+'_encumb_mod'] != '' ? attributes[attr+'_encumb_mod'] : 0; 
   k.log(`Attribute modifier: ${rollObj.attrFvModStr}`);
   rollObj.attrMod = attributes[attr+'_mod']||0;

   rollObj.secretRoll = attributes.whisper == '/sr' ? 1 : 0;

   rollObj.rollStr = rollObj.secretRoll ? attributes['templatestartsecret'] + ` {{roll-name=${rollObj.name}}}` : attributes['templatestart'] + ` {{roll-name=${rollObj.name}}}`;
 

   rollObj.rollStr += `{{roll1=[[1d20cs<1cf>20]]}} {{roll2=[[1d20cs<${rollObj.attribute}cf>20]]}} {{rolld3=[[1D3]]}} {{target=[[${rollObj.attribute} + ${rollObj.attrMod} [${getTranslationByKey('modification-abbr')}] ${rollObj.attrFvModStr} ]]}} {{secretroll=[[${rollObj.secretRoll}]]}}` ;

   const difficulty = getContestTargets(rollObj.attribute);
   k.log(`Contest targets: ${JSON.stringify(difficulty)},`)

   rollObj.rollStr += ` {{veasy=[[${difficulty.veasy}]]}}`;
   rollObj.rollStr += ` {{easy=[[${difficulty.easy}]]}}`;
   rollObj.rollStr += ` {{normal=[[${difficulty.normal}]]}}`;
   rollObj.rollStr += ` {{difficult=[[${difficulty.hard}]]}}`;
   rollObj.rollStr += ` {{vdifficult=[[${difficulty.difficult}]]}}`;
   rollObj.rollStr += ` {{extreme=[[${difficulty.extreme}]]}}`;

   //k.log(`Roll object before execute: ${JSON.stringify(rollObj)}`);
   //const rollCrit = Math.ceil(rollSkill / 10) != 0 ? Math.ceil(rollSkill / 10) : 1;
   executeRoll({rollObj,attributes});
}
k.registerFuncs({rollAttribute});

const rollDescription = function({trigger,attributes,sections,casc}) {
   k.log(`Roll trigger: ${JSON.stringify(trigger)}`);
   const rollObj = {};
   const [section,rowID] = k.parseTriggerName(trigger.name);
   rollObj.skillAttr = section ? 
                     `${section}_${rowID}` : 
                     trigger.name.startsWith("repeating-besvarjelse") ?
                     trigger.name.replace(/-roll/,'').replaceAll(/-/g,'_').toLowerCase() : 
                     trigger.name.replace(/-action/,'').toLowerCase();
   rollObj.name = attributes[`${rollObj.skillAttr}_name`];
   rollObj.description = attributes[`${rollObj.skillAttr}_description`];
   rollObj.descriptionRoll = true; 

   rollObj.secretRoll = attributes.whisper == '/sr' ? 1 : 0;
   rollObj.secretRoll = attributes[`${rollObj.skillAttr}_type`] == 'asecret' ? 1 : rollObj.secretRoll; 

   rollObj.rollStr = rollObj.secretRoll ? attributes['templatestartsecret'] + ` {{roll-name=${rollObj.name}}}` : attributes['templatestart'] + ` {{roll-name=${rollObj.name}}}`;

   rollObj.rollStr += ` {{description=${rollObj.description}}}`;


   executeRoll({rollObj,attributes});

}
k.registerFuncs({rollDescription});

const getContestTargets = function(ge,vs) {
   const max = ge + 9, min = ge - 9 <= 1 ? 1 : ge - 9;
   const sg = vs ? 
      { target: vs }
      : {
         veasy: 1,
         easy: 5,
         normal: 10,
         hard: 15,
         difficult: 20,
         extreme: 25,
      }; 
   const ret = {}; 
   k.log(`GE is ${ge}, max = ${max} and min ${min}`); 

   
   Object.keys(sg).forEach( key => {
      k.log(`Key: ${key}, value: ${sg[key]}`);
      if ( sg[key] <= min ) {
         // autosuccess
         k.log(`Autosuccess: sg[key] <= min : ${sg[key] <= min}`);
         ret[`${key}`] = 100;
      } else if ( sg[key] >= max ) {
         // autofail
         k.log(`Autofail: sg[key] >= max : ${sg[key] >= max}`);
         ret[`${key}`] = 1;
      } else {
         // 14 ge och 5 sg = 19
         // 12 ge och 10 sg = 12
         k.log(`Calculate: ge + 10 - sg : ${ge + 10 - sg[key]}`);
         ret[`${key}`] = ge + 10 - sg[key];
      }
   });
   k.log(`Attribute targets = ${JSON.stringify(ret)}`);
   if ( vs ) { return ret.target; }
   return ret; 
}

const getContestOutcome = function(roll,fv) {
   const diff = parseInt(fv) - parseInt(roll);
   k.log(`>>>> Contest roll ${fv} vs roll ${roll}`);
   var out = 0 
   if ( roll == 20 ) { out = 0; }
   else if ( roll > fv + 9 ) { out = 0; }
   else if ( 10 + diff <= 0 ) { out = 0; }
   else {
      out = 10 + diff; 
   }
   k.log(`>>>> Contest roll result ${out}`);
   return out; 
} 

const rollAttributeContest = function ({trigger,attributes,sections,casc}) {
   //k.log(`Roll trigger: ${JSON.stringify(trigger)}`);
   const rollObj = {};
   const [section,rowID,base] = k.parseTriggerName(trigger.name);
   //k.log(`Base is ${base}`);
   //k.log('Name is '+base.replace(/-/g,'_').replace(/_action/,'').toLowerCase());
   const attr = base.replace(/attr-contest-/,'').replace(/_action/,'');
   rollObj.name = getTranslationByKey('contested-roll') + ": " +  getTranslationByKey(attr.toLowerCase());
   //k.log(`Skill attribute is `+attr);
   //k.log(`Skill level is `+`${attributes[attr]}`);
   rollObj.attribute = attributes[attr];
   
   rollObj.attrFvModStr = attributes[attr+'_encumb_mod'] != '' ? ` ${attributes[attr+'_encumb_mod']} [${getTranslationByKey('overencumbered')}]` : '';
   k.log(`Attribute modifier: ${rollObj.attrFvModStr}`);
   
   rollObj.secretRoll = attributes.whisper == '/sr' ? 1 : 0;
   rollObj.secretRoll = attributes[`${rollObj.skillAttr}_type`] == 'asecret' ? 1 : rollObj.secretRoll; 

   rollObj.rollStr = rollObj.secretRoll ? attributes['templatestartsecret'] + ` {{roll-name=${rollObj.name}}}` : attributes['templatestart'] + ` {{roll-name=${rollObj.name}}}`;

   rollObj.rollStr += ` {{roll1=[[1d10+${rollObj.attribute}]]}} {{roll2=[[1d20cs<${rollObj.attribute}cf>20]]}} {{rolld3=[[1D3]]}} {{secretroll=[[${rollObj.secretRoll}]]}}`;

   //k.log(`Roll object before execute: ${JSON.stringify(rollObj)}`);
   //const rollCrit = Math.ceil(rollSkill / 10) != 0 ? Math.ceil(rollSkill / 10) : 1;
   executeRoll({rollObj,attributes});
}
k.registerFuncs({rollAttributeContest});

// Rolled when clicked Initiativv'rde or Init field in weapon list
const rollInit = async function({trigger,attributes,sections,casc}) {
   k.log(`Roll Init trigger: ${JSON.stringify(trigger)}`);
   /* const [section,rowID,base] = k.parseTriggerName(trigger.name);
   //k.log(`Base is ${base}`);
   const row = section ?
      `${section}_${rowID}_` :
      '';
   const rollObj = {
      name : getTranslationByKey('initiative-value'),
      initBonus: attributes['initiativebonus'],
      initBonusMod: attributes['initiativebonus_mod'],
      init : attributes['initiative'],
      initStr: '',
      initMod : attributes[`initiative_mod`]||0,
      weaponInit: 0,
   }; */
   const rollObj = {
      name: 'Initiativ',
      initMod: attributes.initmod||0,
   };
   const initModStr = rollObj.initMod != 0 ? `+ ${rollObj.initMod} [${getTranslationByKey('modifier-abbr')}]` : ``;
   rollObj.initStr = `1D10 + ${attributes.smi_fv} ${initModStr}`;
   
   rollObj.secretRoll = attributes.whisper == '/sr' ? 1 : 0;
   rollObj.secretRoll = attributes[`${rollObj.skillAttr}_type`] == 'asecret' ? 1 : rollObj.secretRoll; 

   rollObj.rollStr = rollObj.secretRoll ? attributes['templatestartsecret'] + ` {{roll-name=${rollObj.name}}}` : attributes['templatestart'] + ` {{roll-name=${rollObj.name}}}`;

   rollObj.rollStr += ` {{roll1=[[${rollObj.initStr} &{tracker} ]]}} {{secretroll=[[${rollObj.secretRoll}]]}}`;
   //k.log(`Executing roll string: ${rollObj.rollStr}`);
   const roll = await startRoll(rollObj.rollStr);
   //attributes.initiative = parseInt(roll.results.roll1.result) - rollObj.initMod - rollObj.weaponInit;
   //k.log(`Roll: ${JSON.stringify(roll)}`);
   finishRoll(roll.rollId);

   attributes.set();
}
k.registerFuncs({rollInit});

const abilityDice = async function ({trigger,attributes,sections,casc}) {
   //k.log(`Roll trigger: ${JSON.stringify(trigger)}`);
   const rollObj = {};
   const [section,rowID,base] = k.parseTriggerName(trigger.name);
   const row = section ?
      `${section}_${rowID}_` :
      '';
   rollObj.name = base.replace(/-/g,' ').replace(/ action/,'');
   rollObj.name = getTranslationByKey(base.replace(/-action/,'')) != false ? getTranslationByKey(base.replace(/-action/,'')) : rollObj.name;
   //k.log(`Roll name after translation: ${rollObj.name}`);
   rollObj.rollSkill = attributes[`${base.replace(/-/g,'_').replace(/_action/,'').toLowerCase()}`];
   rollObj.rollSkillMod = attributes[`${base.replace(/-/g,'_').replace(/_action/,'').toLowerCase()}_mod`]||0;
   
   rollObj.target = rollObj.rollSkill + rollObj.rollSkillMod;
   //k.log(`Roll object before execute: ${JSON.stringify(rollObj)}`);
   //const rollCrit = Math.ceil(rollSkill / 10) != 0 ? Math.ceil(rollSkill / 10) : 1;

   executeRoll({rollObj,attributes});

}
k.registerFuncs({abilityDice});


const rollAbility = function ({trigger,attributes,sections,casc}) {
   //k.log(`Roll trigger: ${JSON.stringify(trigger)}`);
   const rollObj = {};
   const [section,rowID] = k.parseTriggerName(trigger.name);
   const row = `${section}_${rowID}_`;
   //k.log('Name is '+ attributes[`${row}name`]);
   if ( attributes[`${row}roll`] == '' && attributes[`${row}damage`] == '' ) { return; }
   rollObj.name = attributes[`${row}name`];
   rollObj.abilityDice = attributes[`${row}roll`].toString().replaceAll(/[Tt]/g,'D');

   //k.log(`Skill attribute is `+attributes[`${row}skill`]);
   if ( attributes[`${row}damage`] && attributes[`${row}damage`] != '' ) {
      rollObj.damageButton = true;
      rollObj.damageDice = attributes[`${row}damage`].toString().replaceAll(/[Tt]/g,'D');
   }

   //k.log(`Roll object before execute: ${JSON.stringify(rollObj)}`);
   //const rollCrit = Math.ceil(rollSkill / 10) != 0 ? Math.ceil(rollSkill / 10) : 1;
   executeRoll({rollObj,attributes});
}
k.registerFuncs({rollAbility});

const rollAbilitySkill = async function ({trigger,attributes,sections,casc}) {
   //k.log(`Roll trigger: ${JSON.stringify(trigger)}`);
   const rollObj = {};
   const [section,rowID] = k.parseTriggerName(trigger.name);
   const row = `${section}_${rowID}_`;
   //k.log('Name is '+ attributes[`${row}name`]);
   rollObj.skillAttr = `${section}_${rowID}`;
   rollObj.name = attributes[`${row}name`];
   rollObj.abilitySkillRoll = true; 
   rollObj.target = attributes[`${row}skill`] + (attributes[`${row}skill_mod`]||0);
   const rollCrit = Math.ceil(rollObj.target / 10) != 0 ? Math.ceil(rollObj.target / 10) : 1;

   rollObj.rollStr = attributes['templatestart'] + 
                     ` {{roll-name=${rollObj.name}}}` +
                     ` {{roll1=[[1d100cs<${rollCrit}cf100]]}} {{roll2=[[1d20cs<1cf>20]]}} {{rolld3=[[1D3]]}}` + 
                     ` {{target=[[${rollObj.target}]]}}`;

   //k.log(`Skill attribute is `+attributes[`${row}skill`]);
   if ( attributes[`${row}damage`] && attributes[`${row}damage`] != '' ) {
      rollObj.damageButton = true;
      rollObj.damageDice = attributes[`${row}damage`].toString().replaceAll(/[Tt]/g,'D');
      rollObj.rollStr += ' {{damageRoll=[[0]]}} {{button-label=^{damage}}} {{damageTotal=[[0]]';
   }
   if ( attributes[`${row}ability_resonance`] == '1' || attributes[`${row}ability_resonance`] == 'on' ) {
      //k.log(`Ability with resonance`);
      rollObj.rollStr += ` {{abilityfail=[[0]]}} {{resonance-label=^{resonance}}}`;
      rollObj.resonance = 1; 
   }

   //k.log(`Roll object before execute: ${JSON.stringify(rollObj)}`);
   //const rollCrit = Math.ceil(rollSkill / 10) != 0 ? Math.ceil(rollSkill / 10) : 1;
   executeRoll({rollObj,attributes});

}
k.registerFuncs({rollAbilitySkill});

const rollCustomDice = function({trigger,attributes,sections,casc}) {
   attributes.set();
   const modStr = !attributes.custom_dice_modifier || attributes.custom_dice_modifier == '' ? '' : `+${attributes.custom_dice_modifier}`;
   const rollName = attributes.custom_dice_name == '' ?
                     `${attributes.custom_dice_count}D${attributes.custom_dice_size}${modStr}` : 
                     attributes.custom_dice_name; 
   const rollObj = {
      rollStr: attributes.templatestart + ` {{roll-name=${rollName}}}`,
   };
   rollObj.rollStr += ` {{roll1=[[${attributes.custom_dice_count}D${attributes.custom_dice_size}${modStr}]]}} {{roll2=[[1d20cs<1cf>20]]}} {{rolld3=[[1D3]]}}`;
   executeRoll({rollObj,attributes});
}
k.registerFuncs({rollCustomDice});


