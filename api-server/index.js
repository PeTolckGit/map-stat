const port = 8080;
const express = require('express');
const session = require('express-session');
const cors = require('cors');
const app = express();
const crypto = require('crypto');
const fs = require('fs');

const tdb = require('taffydb').taffy;

const _meta = require('./db/meta.json');
const _coordinates = require('./db/coordinates.json');
const _sessions = require('./db/sessions.json');

const meta = tdb(_meta)();
const coordinates = tdb(_coordinates)();
const sess = tdb(_sessions)();
let sessions = {};

//console.log('db.users: ',users.filter({login:"667"}).get());
const resBuilder = function (req) {
    //console.log('resBuilder req: ', req);
    let respBody = {};
    let actions = {
        get: {
            plgn_meta(data) {
                //console.log('plgn_meta data: ',data);
                return meta.filter({}).get()
            },
            plgn_coordinates(data) {
                return coordinates.filter({}).get();
            },
        },
        set: {
            poligon(data) {
                //console.log('set poligon data: ', data);
                if (!!data.add) {
                    return { "result": "success" };
                }
                return { "result": "success" };
            },
            
        },        
    }

    if(Array.isArray(req)){
        req.forEach(reqItem => {
            if (!!reqItem.mode && (/get|set/).test(reqItem.mode) && !!reqItem.action){
                respBody[reqItem.action] = actions[reqItem.mode][reqItem.action](reqItem);

            }
        });
        return respBody;
    }
    return null;
}

sessions = Object.assign(sessions, sess.filter({}).get());
app.use(session({
    secret: 'keyboard cat',
    resave: false,
    saveUninitialized: true,
    cookie: { maxAge: 3600000 }
}));
app.use(cors());
app.use(express.json());

app.post('/api', async (req, res) => {
    let response = {};
    //console.log('req.body: ', req.body, ' req.rawBody: ', req.rawBody);

     let typeBody = typeof req.body
    // console.log('typeBody: ', typeBody);
    let request = req.body;
    if (typeBody === 'string') {
        try {
            request = JSON.parse(req.body);
        }
        catch (err) {
            console.error(err);
        }
    }

    //console.log('request: ', request);
    const _response = new resBuilder(request);
    Object.assign(response, _response);
        
    
    //console.log('sessions: ', sessions);
    //console.log('response: ', response);
    //setTimeout(()=>{res.send(response)}, 1000);
    res.send(response);
});

app.listen(port, function () {
    console.log('Example app listening on port ' + port + '!');
});
