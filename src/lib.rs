//! Primary Meatware substrate: explicit identities and recursive state-bearing relations.
//! This is a small reference foundation, not a claim that evolution has emerged.

use std::collections::{BTreeMap, BTreeSet};

pub type Id = u64;

#[derive(Clone, Debug, PartialEq)]
pub enum Value {
    Null,
    Bool(bool),
    Integer(i64),
    Number(f64),
    Text(String),
    Sequence(Vec<Value>),
    Map(BTreeMap<String, Value>),
}

impl Value {
    pub fn validate(&self) -> bool {
        match self {
            Self::Number(n) => n.is_finite(),
            Self::Sequence(xs) => xs.iter().all(Self::validate),
            Self::Map(xs) => xs.values().all(Self::validate),
            _ => true,
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub enum Endpoint {
    Entity(Id),
    Relation(Id),
}

#[derive(Clone, Debug, PartialEq)]
pub struct Entity {
    pub id: Id,
    pub properties: BTreeMap<String, Value>,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Relation {
    pub id: Id,
    pub kind: String,
    pub endpoints: Vec<Endpoint>,
    pub properties: BTreeMap<String, Value>,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Error {
    ExhaustedIds,
    MissingEndpoint(Endpoint),
    DuplicateEndpoint(Endpoint),
    InvalidValue(String),
    ReferencedEntity(Id),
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
        let id = self.next_id.checked_add(1).ok_or(Error::ExhaustedIds)?;
        self.next_id = id;
        Ok(id)
    }

    pub fn create_entity(&mut self) -> Result<Id, Error> {
        let id = self.allocate()?;
        self.entities.insert(id, Entity { id, properties: BTreeMap::new() });
        Ok(id)
    }

    pub fn create_relation(
        &mut self,
        kind: impl Into<String>,
        endpoints: Vec<Endpoint>,
    ) -> Result<Id, Error> {
        let mut seen = BTreeSet::new();
        for endpoint in &endpoints {
            if !seen.insert(endpoint.clone()) {
                return Err(Error::DuplicateEndpoint(endpoint.clone()));
            }
            let exists = match endpoint {
                Endpoint::Entity(id) => self.entities.contains_key(id),
                Endpoint::Relation(id) => self.relations.contains_key(id),
            };
            if !exists {
                return Err(Error::MissingEndpoint(endpoint.clone()));
            }
        }
        let id = self.allocate()?;
        self.relations.insert(id, Relation {
            id, kind: kind.into(), endpoints, properties: BTreeMap::new()
        });
        Ok(id)
    }

    pub fn set_entity_property(
        &mut self, id: Id, key: impl Into<String>, value: Value
    ) -> Result<(), Error> {
        if !value.validate() {
            return Err(Error::InvalidValue("non-finite number".into()));
        }
        let entity = self.entities.get_mut(&id)
            .ok_or_else(|| Error::MissingEndpoint(Endpoint::Entity(id)))?;
        entity.properties.insert(key.into(), value);
        Ok(())
    }

    pub fn retire_entity(&mut self, id: Id) -> Result<(), Error> {
        if !self.entities.contains_key(&id) {
            return Err(Error::MissingEndpoint(Endpoint::Entity(id)));
        }
        if self.relations.values().any(|r| r.endpoints.contains(&Endpoint::Entity(id))) {
            return Err(Error::ReferencedEntity(id));
        }
        self.entities.remove(&id);
        self.retired.insert(id);
        Ok(())
    }

    pub fn entity(&self, id: Id) -> Option<&Entity> { self.entities.get(&id) }
    pub fn relation(&self, id: Id) -> Option<&Relation> { self.relations.get(&id) }
    pub fn entities(&self) -> impl Iterator<Item = &Entity> { self.entities.values() }
    pub fn relations(&self) -> impl Iterator<Item = &Relation> { self.relations.values() }
    pub fn counts(&self) -> (usize, usize, usize) {
        (self.entities.len(), self.relations.len(), self.retired.len())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn relations_can_reference_relations_recursively() {
        let mut world = World::default();
        let a = world.create_entity().unwrap();
        let b = world.create_entity().unwrap();
        let pair = world.create_relation("association", vec![Endpoint::Entity(a), Endpoint::Entity(b)]).unwrap();
        let nested = world.create_relation("higher-order", vec![Endpoint::Relation(pair)]).unwrap();
        assert!(world.relation(nested).is_some());
    }

    #[test]
    fn identity_is_not_reused_after_retirement() {
        let mut world = World::default();
        let first = world.create_entity().unwrap();
        world.retire_entity(first).unwrap();
        let second = world.create_entity().unwrap();
        assert!(second > first);
    }

    #[test]
    fn non_finite_state_is_rejected() {
        let mut world = World::default();
        let id = world.create_entity().unwrap();
        assert!(matches!(
            world.set_entity_property(id, "unstable", Value::Number(f64::NAN)),
            Err(Error::InvalidValue(_))
        ));
    }

    #[test]
    fn referenced_entities_cannot_be_retired_silently() {
        let mut world = World::default();
        let id = world.create_entity().unwrap();
        world.create_relation("link", vec![Endpoint::Entity(id)]).unwrap();
        assert_eq!(world.retire_entity(id), Err(Error::ReferencedEntity(id)));
    }
}
