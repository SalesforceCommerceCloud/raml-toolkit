const path = require("path");
const util = require('util');
// Use execFile with an argv array (no shell) so the config-derived ramlFile
// name cannot be interpreted as shell syntax (CWE-78). See W-25442954.
const execFile = util.promisify(require('child_process').execFile);

async function lintAsync(cmdStr, ramlFile) {
    try{
        const { stdout, stderr } = await execFile("npx", [cmdStr, ramlFile, "-p", "mercury"]);
        console.log(stderr, stdout);
    }catch(err) {
        console.log(err.message, err.stdout);
    }
}

function lint(npmLib) {
    if(!npmLib) {
        //use published npm lib by default
        npmLib = "@commerce-apps/raml-toolkit";
    }
    const apiConfig = require(path.resolve("/apis/api-config.json"));
    Object.keys(apiConfig).forEach(s => {
          apiConfig[s].forEach(t => {
              lintAsync(npmLib,
                  path.resolve(`/apis/${t.assetId}/${t.fatRaml.mainFile}`));
          });
      });
}

lint(process.argv[2]);


