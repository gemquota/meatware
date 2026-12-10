pub mod platform;
pub mod research;
use std::collections::{BTreeMap, BTreeSet};

pub type Id = u64;

#[derive(Clone, Debug, PartialEq)]
pub enum Value {
    Null, Bool(bool), Integer(i64), Number(f64), Text(String),
    Sequence(Vec<Value>), Map(BTreeMap<String, Value>),
}
impl Value {
    pub fn validate(&self) -> bool {
        match self {
            Self::Number(n) => n.is_finite(),
            Self::Sequence(v) => v.iter().all(Self::validate),
            Self::Map(v) => v.values().all(Self::validate),
            _ => true,
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub enum Endpoint { Entity(Id), Relation(Id) }

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum PropertyType { Null, Bool, Integer, Number, Text, Sequence, Map }
impl PropertyType {
    fn accepts(self, value: &Value) -> bool {
        matches!((self, value),
            (Self::Null, Value::Null) | (Self::Bool, Value::Bool(_)) |
            (Self::Integer, Value::Integer(_)) | (Self::Number, Value::Number(_) | Value::Integer(_)) |
            (Self::Text, Value::Text(_)) | (Self::Sequence, Value::Sequence(_)) |
            (Self::Map, Value::Map(_)))
    }
}
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PropertyRule { pub value_type: PropertyType, pub required: bool }
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct EntitySchema { pub properties: BTreeMap<String, PropertyRule> }

#[derive(Clone, Debug, PartialEq)]
pub struct Entity { pub id: Id, pub kind: String, pub properties: BTreeMap<String, Value> }
#[derive(Clone, Debug, PartialEq)]
pub struct Relation {
    pub id: Id, pub kind: String, pub endpoints: Vec<Endpoint>,
    pub properties: BTreeMap<String, Value>,
}
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Error {
    ExhaustedIds, MissingEndpoint(Endpoint), DuplicateEndpoint(Endpoint),
    InvalidValue, InvalidSchema, SchemaViolation { entity: Id, property: String }, ReferencedEntity(Id),
}

#[derive(Clone, Debug, Default)]
pub struct World {
    next_id: Id,
    entities: BTreeMap<Id, Entity>,
    relations: BTreeMap<Id, Relation>,
    retired: BTreeSet<Id>,
    schemas: BTreeMap<String, EntitySchema>,
}
impl World {
    fn allocate(&mut self) -> Result<Id, Error> {
        self.next_id = self.next_id.checked_add(1).ok_or(Error::ExhaustedIds)?;
        Ok(self.next_id)
    }
    pub fn register_schema(&mut self, kind: impl Into<String>, schema: EntitySchema) -> Result<(), Error> {
        let kind=kind.into();
        if kind.trim().is_empty() || schema.properties.keys().any(|k| k.trim().is_empty()) ||
            self.schemas.contains_key(&kind) { return Err(Error::InvalidSchema); }
        for entity in self.entities.values().filter(|e| e.kind == kind) {
            Self::validate_entity_against(entity, &schema)?;
        }
        self.schemas.insert(kind, schema);
        Ok(())
    }
    fn validate_entity_against(entity: &Entity, schema: &EntitySchema) -> Result<(), Error> {
        for (key, value) in &entity.properties {
            let Some(rule)=schema.properties.get(key) else {
                return Err(Error::SchemaViolation { entity: entity.id, property: key.clone() });
            };
            if !rule.value_type.accepts(value) {
                return Err(Error::SchemaViolation { entity: entity.id, property: key.clone() });
            }
        }
        for (key, rule) in &schema.properties {
            if rule.required && !entity.properties.contains_key(key) {
                return Err(Error::SchemaViolation { entity: entity.id, property: key.clone() });
            }
        }
        Ok(())
    }
    pub fn validate_schemas(&self) -> Result<(), Error> {
        for entity in self.entities.values() {
            if let Some(schema)=self.schemas.get(&entity.kind) {
                Self::validate_entity_against(entity, schema)?;
            }
        }
        Ok(())
    }
    pub fn create_entity(&mut self) -> Result<Id, Error> { self.create_typed_entity("entity") }
    pub fn create_typed_entity(&mut self, kind: impl Into<String>) -> Result<Id, Error> {
        let kind = kind.into();
        if kind.trim().is_empty() { return Err(Error::InvalidValue); }
        let id = self.allocate()?;
        self.entities.insert(id, Entity { id, kind, properties: BTreeMap::new() });
        Ok(id)
    }
    pub fn create_relation(&mut self, kind: impl Into<String>, endpoints: Vec<Endpoint>) -> Result<Id, Error> {
        let mut seen = BTreeSet::new();
        for ep in &endpoints {
            if !seen.insert(ep.clone()) { return Err(Error::DuplicateEndpoint(ep.clone())); }
            let exists = match ep {
                Endpoint::Entity(id) => self.entities.contains_key(id),
                Endpoint::Relation(id) => self.relations.contains_key(id),
            };
            if !exists { return Err(Error::MissingEndpoint(ep.clone())); }
        }
        let id = self.allocate()?;
        self.relations.insert(id, Relation { id, kind: kind.into(), endpoints, properties: BTreeMap::new() });
        Ok(id)
    }
    pub fn set_entity_property(&mut self, id: Id, key: impl Into<String>, value: Value) -> Result<(), Error> {
        if !value.validate() { return Err(Error::InvalidValue); }
        let key=key.into();
        let entity = self.entities.get(&id).ok_or_else(|| Error::MissingEndpoint(Endpoint::Entity(id)))?;
        if let Some(schema)=self.schemas.get(&entity.kind) {
            let Some(rule)=schema.properties.get(&key) else {
                return Err(Error::SchemaViolation { entity: id, property: key });
            };
            if !rule.value_type.accepts(&value) {
                return Err(Error::SchemaViolation { entity: id, property: key });
            }
        }
        self.entities.get_mut(&id).expect("entity checked above").properties.insert(key, value);
        Ok(())
    }
    pub fn retire_entity(&mut self, id: Id) -> Result<(), Error> {
        if !self.entities.contains_key(&id) { return Err(Error::MissingEndpoint(Endpoint::Entity(id))); }
        if self.relations.values().any(|r| r.endpoints.contains(&Endpoint::Entity(id))) {
            return Err(Error::ReferencedEntity(id));
        }
        self.entities.remove(&id);
        self.retired.insert(id);
        Ok(())
    }
    pub fn set_relation_property(&mut self, id: Id, key: impl Into<String>, value: Value) -> Result<(), Error> {
        if !value.validate() { return Err(Error::InvalidValue); }
        let relation = self.relations.get_mut(&id).ok_or_else(|| Error::MissingEndpoint(Endpoint::Relation(id)))?;
        relation.properties.insert(key.into(), value);
        Ok(())
    }
    pub fn entity(&self, id: Id) -> Option<&Entity> { self.entities.get(&id) }
    pub fn entity_properties(&self, id: Id) -> Option<&BTreeMap<String, Value>> { self.entities.get(&id).map(|e| &e.properties) }
    pub fn relation_properties(&self, id: Id) -> Option<&BTreeMap<String, Value>> { self.relations.get(&id).map(|r| &r.properties) }
    /// Returns all nested relations reachable from this relation.
    pub fn nested_relation_closure(&self, root: Id) -> Option<BTreeSet<Id>> {
        if !self.relations.contains_key(&root) { return None; }
        let mut found=BTreeSet::new(); let mut stack=vec![root];
        while let Some(id)=stack.pop() {
            if let Some(relation)=self.relations.get(&id) {
                for endpoint in &relation.endpoints {
                    if let Endpoint::Relation(child)=endpoint {
                        if found.insert(*child) { stack.push(*child); }
                    }
                }
            }
        }
        Some(found)
    }
    pub fn relation(&self, id: Id) -> Option<&Relation> { self.relations.get(&id) }
    pub fn entities(&self) -> impl Iterator<Item=&Entity> { self.entities.values() }
    pub fn relations(&self) -> impl Iterator<Item=&Relation> { self.relations.values() }
    pub fn counts(&self) -> (usize, usize, usize) { (self.entities.len(), self.relations.len(), self.retired.len()) }
}


/// Conditions are evaluated against one immutable world snapshot.
#[derive(Clone, Debug, PartialEq)]
pub enum RuleCondition {
    EntityExists { id: Id },
    PropertyEquals { id: Id, key: String, value: Value },
}
#[derive(Clone, Debug, PartialEq)]
pub struct Rule {
    pub id: u64,
    pub priority: i32,
    pub condition: RuleCondition,
    pub mutation: Mutation,
}
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum RuleError { DuplicateId(u64) }

/// A mutation is data until a complete batch validates against a candidate world.
#[derive(Clone, Debug, PartialEq)]
pub enum Mutation {
    CreateEntity,
    CreateTypedEntity { kind: String },
    CreateRelation { kind: String, endpoints: Vec<Endpoint> },
    SetEntityProperty { id: Id, key: String, value: Value },
    RetireEntity { id: Id },
}
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct CommitRecord { pub revision: u64, pub mutation_count: usize, pub entity_count: usize, pub relation_count: usize }
#[derive(Clone, Debug, PartialEq)]
pub enum TransactionError { World(Error), EmptyBatch, RevisionExhausted }

/// Sequential reference transaction engine. Failed batches leave world and history unchanged.
#[derive(Clone, Debug, Default)]
pub struct Engine {
    world: World,
    pending: Vec<Mutation>,
    history: Vec<CommitRecord>,
}
impl Engine {
    pub fn world(&self) -> &World { &self.world }
    pub fn pending(&self) -> &[Mutation] { &self.pending }
    pub fn history(&self) -> &[CommitRecord] { &self.history }
    /// Evaluate rules in ascending (priority, id) order against the same world snapshot.
    /// The returned mutations are not applied; callers explicitly stage and commit them.
    pub fn evaluate_rules(&self, rules: &[Rule]) -> Result<Vec<Mutation>, RuleError> {
        let mut ordered: Vec<&Rule> = rules.iter().collect();
        ordered.sort_by_key(|rule| (rule.priority, rule.id));
        for pair in ordered.windows(2) {
            if pair[0].id == pair[1].id { return Err(RuleError::DuplicateId(pair[0].id)); }
        }
        let mut output = Vec::new();
        for rule in ordered {
            let matches = match &rule.condition {
                RuleCondition::EntityExists { id } => self.world.entity(*id).is_some(),
                RuleCondition::PropertyEquals { id, key, value } =>
                    self.world.entity(*id).and_then(|e| e.properties.get(key)) == Some(value),
            };
            if matches { output.push(rule.mutation.clone()); }
        }
        Ok(output)
    }
    pub fn propose(&mut self, mutation: Mutation) { self.pending.push(mutation); }
    pub fn discard_pending(&mut self) { self.pending.clear(); }
    pub fn validate_pending(&self) -> Result<(), TransactionError> {
        if self.pending.is_empty() { return Err(TransactionError::EmptyBatch); }
        let mut candidate = self.world.clone();
        for mutation in &self.pending { Self::apply(&mut candidate, mutation.clone()).map_err(TransactionError::World)?; }
        candidate.validate_schemas().map_err(TransactionError::World)?;
        Ok(())
    }
    pub fn commit_pending(&mut self) -> Result<&CommitRecord, TransactionError> {
        if self.pending.is_empty() { return Err(TransactionError::EmptyBatch); }
        let revision = (self.history.len() as u64).checked_add(1).ok_or(TransactionError::RevisionExhausted)?;
        let mut candidate = self.world.clone();
        for mutation in &self.pending { Self::apply(&mut candidate, mutation.clone()).map_err(TransactionError::World)?; }
        candidate.validate_schemas().map_err(TransactionError::World)?;
        let (entity_count, relation_count, _) = candidate.counts();
        let record = CommitRecord { revision, mutation_count: self.pending.len(), entity_count, relation_count };
        self.world = candidate;
        self.pending.clear();
        self.history.push(record);
        Ok(self.history.last().expect("record was just appended"))
    }
    fn apply(world: &mut World, mutation: Mutation) -> Result<(), Error> {
        match mutation {
            Mutation::CreateEntity => { world.create_entity()?; }
            Mutation::CreateTypedEntity { kind } => { world.create_typed_entity(kind)?; }
            Mutation::CreateRelation { kind, endpoints } => { world.create_relation(kind, endpoints)?; }
            Mutation::SetEntityProperty { id, key, value } => world.set_entity_property(id, key, value)?,
            Mutation::RetireEntity { id } => world.retire_entity(id)?,
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn rule_evaluation_is_deterministic_across_input_order() {
        let mut engine=Engine::default();
        engine.propose(Mutation::CreateEntity);
        engine.commit_pending().unwrap();
        let rules=vec![
            Rule { id:20, priority:2, condition:RuleCondition::EntityExists { id:1 }, mutation:Mutation::SetEntityProperty { id:1,key:"b".into(),value:Value::Integer(2) } },
            Rule { id:10, priority:1, condition:RuleCondition::PropertyEquals { id:1,key:"ready".into(),value:Value::Bool(true) }, mutation:Mutation::SetEntityProperty { id:1,key:"a".into(),value:Value::Integer(1) } },
            Rule { id:30, priority:2, condition:RuleCondition::EntityExists { id:999 }, mutation:Mutation::CreateEntity },
        ];
        let forward=engine.evaluate_rules(&rules).unwrap();
        let reversed:Vec<Rule>=rules.iter().cloned().rev().collect();
        assert_eq!(forward,engine.evaluate_rules(&reversed).unwrap());
        assert_eq!(forward.len(),1);
        assert!(engine.pending().is_empty());
    }
    #[test] fn duplicate_rule_ids_are_rejected() {
        let engine=Engine::default();
        let rule=Rule { id:1,priority:0,condition:RuleCondition::EntityExists { id:1 },mutation:Mutation::CreateEntity };
        assert_eq!(engine.evaluate_rules(&[rule.clone(),rule]),Err(RuleError::DuplicateId(1)));
    }
    #[test] fn schemas_enforce_types_required_fields_and_atomic_commit() {
        let mut world=World::default();
        let mut schema=EntitySchema::default();
        schema.properties.insert("energy".into(),PropertyRule { value_type:PropertyType::Number, required:true });
        schema.properties.insert("name".into(),PropertyRule { value_type:PropertyType::Text, required:false });
        world.register_schema("organism",schema).unwrap();
        let id=world.create_typed_entity("organism").unwrap();
        assert_eq!(world.set_entity_property(id,"energy",Value::Text("high".into())),Err(Error::SchemaViolation { entity:id, property:"energy".into() }));
        world.set_entity_property(id,"energy",Value::Number(4.0)).unwrap();
        world.set_entity_property(id,"name",Value::Text("cell".into())).unwrap();
        assert!(world.validate_schemas().is_ok());
        assert_eq!(world.set_entity_property(id,"unknown",Value::Bool(true)),Err(Error::SchemaViolation { entity:id, property:"unknown".into() }));
    }
    #[test] fn transaction_rejects_incomplete_schema_entity_without_partial_commit() {
        let mut e=Engine::default();
        let mut schema=EntitySchema::default();
        schema.properties.insert("energy".into(),PropertyRule { value_type:PropertyType::Number, required:true });
        e.world.register_schema("organism",schema).unwrap();
        e.propose(Mutation::CreateTypedEntity { kind:"organism".into() });
        assert!(e.commit_pending().is_err());
        assert_eq!(e.world().counts(),(0,0,0));
        e.discard_pending();
        e.propose(Mutation::CreateTypedEntity { kind:"organism".into() });
        e.propose(Mutation::SetEntityProperty { id:1,key:"energy".into(),value:Value::Number(2.0) });
        assert!(e.commit_pending().is_ok());
    }
    #[test] fn nested_relation_closure_traverses_multiple_levels() {
        let mut w=World::default(); let a=w.create_entity().unwrap();
        let inner=w.create_relation("inner",vec![Endpoint::Entity(a)]).unwrap();
        let middle=w.create_relation("middle",vec![Endpoint::Relation(inner)]).unwrap();
        let outer=w.create_relation("outer",vec![Endpoint::Relation(middle)]).unwrap();
        assert_eq!(w.nested_relation_closure(outer).unwrap(),BTreeSet::from([inner,middle]));
    }
    #[test] fn typed_entities_and_multi_property_inspection() {
        let mut w=World::default(); let id=w.create_typed_entity("organism").unwrap();
        w.set_entity_property(id,"energy",Value::Number(12.5)).unwrap();
        w.set_entity_property(id,"age",Value::Integer(3)).unwrap();
        assert_eq!(w.entity(id).unwrap().kind,"organism");
        assert_eq!(w.entity_properties(id).unwrap().len(),2);
    }
    #[test] fn relation_properties_are_inspectable() {
        let mut w=World::default(); let a=w.create_entity().unwrap();
        let r=w.create_relation("contains",vec![Endpoint::Entity(a)]).unwrap();
        w.set_relation_property(r,"weight",Value::Number(0.75)).unwrap();
        assert_eq!(w.relation_properties(r).unwrap().len(),1);
    }
    #[test] fn relations_can_reference_relations() {
        let mut w=World::default(); let a=w.create_entity().unwrap(); let b=w.create_entity().unwrap();
        let r=w.create_relation("pair",vec![Endpoint::Entity(a),Endpoint::Entity(b)]).unwrap();
        let nested=w.create_relation("higher",vec![Endpoint::Relation(r)]).unwrap();
        assert!(w.relation(nested).is_some());
    }
    #[test] fn retired_ids_are_not_reused() {
        let mut w=World::default(); let a=w.create_entity().unwrap(); w.retire_entity(a).unwrap();
        assert!(w.create_entity().unwrap()>a);
    }
    #[test] fn non_finite_values_are_rejected() {
        let mut w=World::default(); let id=w.create_entity().unwrap();
        assert_eq!(w.set_entity_property(id,"bad",Value::Number(f64::NAN)),Err(Error::InvalidValue));
    }
    #[test] fn referenced_entities_cannot_be_retired() {
        let mut w=World::default(); let id=w.create_entity().unwrap();
        w.create_relation("link",vec![Endpoint::Entity(id)]).unwrap();
        assert_eq!(w.retire_entity(id),Err(Error::ReferencedEntity(id)));
    }

    #[test] fn transaction_batch_commits_atomically() {
        let mut e = Engine::default();
        e.propose(Mutation::CreateEntity);
        e.propose(Mutation::CreateEntity);
        e.validate_pending().unwrap();
        let record = e.commit_pending().unwrap().clone();
        assert_eq!(record.revision, 1);
        assert_eq!(record.entity_count, 2);
        assert_eq!(e.history().len(), 1);
        assert!(e.pending().is_empty());
    }
    #[test] fn invalid_transaction_leaves_world_and_history_unchanged() {
        let mut e = Engine::default();
        e.propose(Mutation::CreateEntity);
        e.propose(Mutation::RetireEntity { id: 999 });
        assert!(e.commit_pending().is_err());
        assert_eq!(e.world().counts(), (0, 0, 0));
        assert!(e.history().is_empty());
        assert_eq!(e.pending().len(), 2);
    }
    #[test] fn relation_batch_uses_prior_staged_entities() {
        let mut e = Engine::default();
        e.propose(Mutation::CreateEntity);
        e.propose(Mutation::CreateEntity);
        e.propose(Mutation::CreateRelation { kind: "pair".into(), endpoints: vec![Endpoint::Entity(1), Endpoint::Entity(2)] });
        e.commit_pending().unwrap();
        assert_eq!(e.world().counts(), (2, 1, 0));
    }

}
