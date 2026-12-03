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

#[derive(Clone, Debug, PartialEq)]
pub struct Entity { pub id: Id, pub properties: BTreeMap<String, Value> }
#[derive(Clone, Debug, PartialEq)]
pub struct Relation {
    pub id: Id, pub kind: String, pub endpoints: Vec<Endpoint>,
    pub properties: BTreeMap<String, Value>,
}
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Error {
    ExhaustedIds, MissingEndpoint(Endpoint), DuplicateEndpoint(Endpoint),
    InvalidValue, ReferencedEntity(Id),
}

#[derive(Clone, Debug, Default)]
pub struct World {
    next_id: Id,
    entities: BTreeMap<Id, Entity>,
    relations: BTreeMap<Id, Relation>,
    retired: BTreeSet<Id>,
}
impl World {
    fn allocate(&mut self) -> Result<Id, Error> {
        self.next_id = self.next_id.checked_add(1).ok_or(Error::ExhaustedIds)?;
        Ok(self.next_id)
    }
    pub fn create_entity(&mut self) -> Result<Id, Error> {
        let id = self.allocate()?;
        self.entities.insert(id, Entity { id, properties: BTreeMap::new() });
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
        let entity = self.entities.get_mut(&id).ok_or_else(|| Error::MissingEndpoint(Endpoint::Entity(id)))?;
        entity.properties.insert(key.into(), value);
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
    pub fn entity(&self, id: Id) -> Option<&Entity> { self.entities.get(&id) }
    pub fn relation(&self, id: Id) -> Option<&Relation> { self.relations.get(&id) }
    pub fn entities(&self) -> impl Iterator<Item=&Entity> { self.entities.values() }
    pub fn relations(&self) -> impl Iterator<Item=&Relation> { self.relations.values() }
    pub fn counts(&self) -> (usize, usize, usize) { (self.entities.len(), self.relations.len(), self.retired.len()) }
}

#[cfg(test)]
mod tests {
    use super::*;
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
}
